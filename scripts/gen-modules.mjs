/**
 * 构建前生成十个模块页（养心阁 / 留影轩 / 听松小榭 ...）
 * 由 npm run build / npm run dev 自动触发
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs')
const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))

// 每个模块的空态提示，顺便当字段说明
const HINTS = {
  novels: '小说的字段：`title`、`date`、`summary`、`status`（如「连载中」）、`link`。数据在 `data/novels.json`。',
  notes: '心得的字段：`date`、`text` 或 `title` + `summary`、`tags`。数据在 `data/notes.json`。',
  photography: '摄影的字段：`file`（图片路径）、`title`、`date`、`place`、`note`。图片放 `docs/public/photos/`，数据在 `data/photography.json`。',
  gallery: '日常影像的字段：`file`、`title`、`date`、`note`。图片放 `docs/public/photos/`，数据在 `data/gallery.json`。',
  videos: '视频的字段：`title`、`date`、`type`（`bilibili`/`youtube`/`local`）、`id` 或 `src`、`poster`、`summary`。数据在 `data/videos.json`。',
  music: '音乐的字段：`title`、`artist`、`date`、`type`（`netease` 填歌曲 ID，`local` 填 `src`）、`note`。数据在 `data/music.json`。',
  places: '打卡点的字段：`name`、`date`、`place`、`image`、`note`、`url`（地图链接）。数据在 `data/places.json`。',
  objects: '器物的字段：`name`、`date`、`price`、`image`、`url`、`comment`、`tags`。数据在 `data/objects.json`。',
  games: '游戏的字段：`name`、`date`、`platform`、`image`、`comment`、`tags`。数据在 `data/games.json`。'
}

let written = 0
for (const m of modules) {
  if (m.kind === 'posts') continue
  const dir = path.join(docsDir, m.key)
  fs.mkdirSync(dir, { recursive: true })
  const md = `---
title: ${m.name}
description: ${m.subtitle}
aside: false
---

<script setup>
import items from '../../data/${m.data}.json'
</script>

<h1 class="module-title">${m.name}</h1>

<p class="module-lead">${m.subtitle}</p>

<ModuleList kind="${m.kind}" :items="items" hint=${JSON.stringify(HINTS[m.data] || '')} />
`
  fs.writeFileSync(path.join(dir, 'index.md'), md, 'utf-8')
  written++
}

console.log(`[modules] 已生成 ${written} 个模块页`)
