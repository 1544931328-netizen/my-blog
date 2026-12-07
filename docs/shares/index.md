---
title: 分享
description: 短想法、链接和随手记
aside: false
---

# 分享

<script setup>
import shares from '../../data/shares.json'

const list = [...shares].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
</script>

<p class="module-lead">不适合写成整篇文章的东西：一句话感想、读到的链接、临时记录。</p>

<div v-if="!list.length" class="module-empty">
  <p class="module-empty-title">还没有内容</p>
  <p>在 <code>data/shares.json</code> 里加记录，<code>text</code> 是正文，<code>link</code> 和 <code>linkTitle</code> 可选。</p>
  <pre><code>[
  { "date": "2026-12-07", "text": "今天想明白的一件事：……", "link": "https://example.com", "linkTitle": "延伸阅读" }
]</code></pre>
</div>

<ol v-else class="share-list">
  <li v-for="(s, i) in list" :key="i" class="share-item">
    <time class="share-date">{{ s.date }}</time>
    <div class="share-body">
      <p class="share-text">{{ s.text }}</p>
      <a v-if="s.link" class="share-link" :href="s.link" target="_blank" rel="noopener">
        {{ s.linkTitle || s.link }}
      </a>
      <span v-if="s.tags && s.tags.length" class="share-tags">
        <span v-for="t in s.tags" :key="t" class="post-tag">{{ t }}</span>
      </span>
    </div>
  </li>
</ol>
