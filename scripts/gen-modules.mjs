/**
 * 构建前生成模块页（日志以外的板块）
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
  images: '还没有影像。拍到了再放进来。',
  picks: '还没有写品推。用得久了才会写。',
  aesthetics: '还没有笔记。看到好的会记一笔。',
  recipes: '还没有菜。',
  music: '把网易云的分享链接发过来，会出现在这里，点一下就能听。'
}

// 空态用板块自己的题图垫底，比一块白板好看
const COVERS = {
  images: 'autumn-pond',
  picks: 'tile-picks',
  aesthetics: 'tile-aesthetics',
  recipes: 'tile-recipes',
  music: 'tile-music'
}

// 不同板块用不同组件：时间轴（影像）、音乐墙（音乐）、通用列表（其余）
const body = (m) => {
  const cover = COVERS[m.data] || ''
  if (m.kind === 'timeline') {
    return `<script setup>
import items from '../../data/${m.data}.json'
import days from '../../data/${m.data}-days.json'
</script>

<PhotoTimeline :items="items" :days="days" cover="${cover}" prefix="${BASE}" hint=${JSON.stringify(HINTS[m.data] || '')} />`
  }
  if (m.kind === 'music') {
    return `<script setup>
import items from '../../data/${m.data}.json'
</script>

<MusicWall :items="items" cover="${cover}" prefix="${BASE}" hint=${JSON.stringify(HINTS[m.data] || '')} />`
  }
  return `<script setup>
import items from '../../data/${m.data}.json'
</script>

<ModuleList kind="${m.kind}" :items="items" base="/${m.key}" prefix="${BASE}" cover="${cover}" hint=${JSON.stringify(HINTS[m.data] || '')} />`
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

${body(m)}
`
  fs.writeFileSync(path.join(dir, 'index.md'), md, 'utf-8')
  written++
}

console.log(`[modules] 已生成 ${written} 个模块页`)
