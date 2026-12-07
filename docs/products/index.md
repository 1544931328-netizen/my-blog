---
title: 推荐
description: 用过觉得值得的东西
aside: false
---

# 推荐

<script setup>
import products from '../../data/products.json'

const list = [...products].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
</script>

<p class="module-lead">真心在用的东西，不是广告。买了不合适别怪我，先看下面的备注。</p>

<div v-if="!list.length" class="module-empty">
  <p class="module-empty-title">还没有推荐</p>
  <p>在 <code>data/products.json</code> 里加记录。<code>image</code> 可以是外链，也可以是 <code>/photos/xxx.jpg</code> 这种站内图。</p>
  <pre><code>[
  {
    "name": "手冲滤杯",
    "date": "2026-12-07",
    "image": "/photos/2026-12-07-dripper.jpg",
    "url": "https://example.com/item",
    "price": "¥128",
    "comment": "为什么值得买，一句话说清。",
    "tags": ["咖啡"]
  }
]</code></pre>
</div>

<div v-else class="product-list">
  <article v-for="p in list" :key="p.name" class="product-card">
    <a v-if="p.image" class="product-media" :href="p.url || p.image" target="_blank" rel="noopener">
      <img :src="p.image" :alt="p.name" loading="lazy" />
    </a>
    <div class="product-body">
      <div class="product-head">
        <h3 class="product-name">
          <a v-if="p.url" :href="p.url" target="_blank" rel="noopener">{{ p.name }}</a>
          <template v-else>{{ p.name }}</template>
        </h3>
        <span v-if="p.price" class="product-price">{{ p.price }}</span>
      </div>
      <p v-if="p.comment" class="product-comment">{{ p.comment }}</p>
      <div class="product-foot">
        <span v-if="p.tags && p.tags.length" class="product-tags">
          <span v-for="t in p.tags" :key="t" class="post-tag">{{ t }}</span>
        </span>
        <time v-if="p.date" class="product-date">{{ p.date }}</time>
      </div>
    </div>
  </article>
</div>
