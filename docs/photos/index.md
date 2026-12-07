---
title: 相册
description: 照片墙
aside: false
---

# 相册

<script setup>
import photos from '../../data/photos.json'

const list = [...photos].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
</script>

<p class="module-lead">随手拍下的、值得留下的。点开看大图。</p>
<div v-if="!list.length" class="module-empty">
  <p class="module-empty-title">还没有照片</p>
  <p>把图片放进 <code>docs/public/photos/</code>，然后在 <code>data/photos.json</code> 里加一条记录，页面会自动出现。</p>
  <pre><code>[
  {
    "file": "/photos/2026-12-07-西湖.jpg",
    "title": "西湖边的傍晚",
    "date": "2026-12-07",
    "place": "杭州",
    "note": "一句话说明"
  }
]</code></pre>
</div>

<div v-else class="photo-grid">
  <figure v-for="p in list" :key="p.file" class="photo-card">
    <a :href="p.file" target="_blank" rel="noopener">
      <img :src="p.file" :alt="p.title || ''" loading="lazy" />
    </a>
    <figcaption>
      <strong v-if="p.title">{{ p.title }}</strong>
      <span class="photo-meta">
        <time v-if="p.date">{{ p.date }}</time>
        <template v-if="p.place"> · {{ p.place }}</template>
      </span>
      <p v-if="p.note" class="photo-note">{{ p.note }}</p>
    </figcaption>
  </figure>
</div>
