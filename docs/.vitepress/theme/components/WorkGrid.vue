<script setup>
import { computed } from 'vue'
import { withBase } from 'vitepress'
import works from '../../../../data/works.json'

const coverOf = (file) =>
  withBase(file.replace(/^\/photos\//, '/photos/opt/').replace(/\.(jpe?g|png)$/i, '-480.webp'))
const coverAvifOf = (file) =>
  withBase(file.replace(/^\/photos\//, '/photos/opt/').replace(/\.(jpe?g|png)$/i, '-480.avif'))

const total = computed(() =>
  Math.round(
    works
      .map((w) => parseFloat(String(w.words).replace(/[^\d.]/g, '')))
      .filter((n) => !Number.isNaN(n))
      .reduce((a, b) => a + b, 0)
  )
)
</script>

<template>
  <div class="home works-page">
    <section class="works-head reveal">
      <p class="hero-eyebrow">Writing</p>
      <h1 class="works-title">作品</h1>
      <p class="works-lead">四本书，四个题材，都挂在起点，全部免费。搜“裘维瀚”就能找到。</p>
    </section>

    <div class="work-stats reveal">
      <div class="work-stat"><b>{{ works.length }}</b><span>部作品</span></div>
      <div class="work-stat"><b>{{ total }}</b><span>万字</span></div>
      <div class="work-stat"><b>4</b><span>个题材</span></div>
      <div class="work-stat"><b>0 元</b><span>全部免费</span></div>
    </div>

    <div class="work-list">
      <article v-for="w in works" :key="w.key" class="work-card reveal">
        <a class="work-cover" :href="w.href" target="_blank" rel="noopener">
          <picture>
            <source type="image/avif" :srcset="coverAvifOf(w.cover)" />
            <img :src="coverOf(w.cover)" :alt="`《${w.title}》封面`" loading="eager" decoding="async" />
          </picture>
        </a>
        <div class="work-body">
          <p class="work-genre">{{ w.genre }} · {{ w.platform }}</p>
          <h2 class="work-title">
            <a :href="w.href" target="_blank" rel="noopener">{{ w.title }}</a>
          </h2>
          <p class="work-line">{{ w.logline }}</p>
          <p class="work-quote">{{ w.note }}</p>
          <p class="work-meta">{{ [w.words, w.chapters, w.status].filter(Boolean).join(' · ') }}</p>
          <p v-if="w.badge" class="work-badge">{{ w.badge }} 参赛作品</p>
          <a class="btn btn-text work-go" :href="w.href" target="_blank" rel="noopener">去起点读 <i aria-hidden="true">↗</i></a>
        </div>
      </article>
    </div>

    <p class="works-foot reveal">日常更新在<a :href="withBase('/journal/')">日志</a>，更多介绍见<a :href="withBase('/about')">关于</a>。</p>
  </div>
</template>
