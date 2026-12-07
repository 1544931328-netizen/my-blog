---
title: 视频
description: 视频随手记
aside: false
---

# 视频

<script setup>
import videos from '../../data/videos.json'

const list = [...videos].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

const src = (v) => {
  if (v.type === 'bilibili') return `https://player.bilibili.com/player.html?bvid=${v.id}&page=1&high_quality=1&autoplay=0`
  if (v.type === 'youtube') return `https://www.youtube.com/embed/${v.id}`
  return v.src || ''
}
</script>

<p class="module-lead">自己拍的、剪的，或者觉得值得反复看的。</p>

<div v-if="!list.length" class="module-empty">
  <p class="module-empty-title">还没有视频</p>
  <p>在 <code>data/videos.json</code> 里加记录。<code>type</code> 支持 <code>bilibili</code>（填 BV 号）、<code>youtube</code>（填视频 ID）、<code>local</code>（填 <code>/videos/xxx.mp4</code>，文件放 <code>docs/public/videos/</code>）。</p>
  <pre><code>[
  { "title": "在山里的一天", "date": "2026-12-07", "type": "bilibili", "id": "BV1xx411c7mD", "summary": "一句话" },
  { "title": "剪片花絮", "date": "2026-12-06", "type": "local", "src": "/videos/2026-12-06.mp4", "poster": "/videos/2026-12-06.jpg" }
]</code></pre>
</div>

<div v-else class="video-grid">
  <article v-for="v in list" :key="v.title + v.date" class="video-card">
    <div class="video-frame">
      <video v-if="v.type === 'local'" :src="src(v)" :poster="v.poster || undefined" controls preload="metadata"></video>
      <iframe
        v-else
        :src="src(v)"
        loading="lazy"
        scrolling="no"
        frameborder="0"
        allowfullscreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      ></iframe>
    </div>
    <div class="video-body">
      <h3 class="video-title">{{ v.title }}</h3>
      <span class="video-meta"><time v-if="v.date">{{ v.date }}</time><template v-if="v.source"> · {{ v.source }}</template></span>
      <p v-if="v.summary" class="video-summary">{{ v.summary }}</p>
    </div>
  </article>
</div>
