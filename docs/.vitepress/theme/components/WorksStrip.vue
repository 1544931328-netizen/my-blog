<script setup>
import { computed } from 'vue'
import { withBase } from 'vitepress'
import works from '../../../../data/works.json'

const coverOf = (file) =>
  withBase(file.replace(/^\/photos\//, '/photos/opt/').replace(/\.(jpe?g|png)$/i, '-480.webp'))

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
  <section class="works-strip">
    <div class="section-head reveal">
      <h2>在起点写的四本书</h2>
      <p>仙侠、奇幻、架空历史、悬疑灵异。{{ total }} 万字，全部免费。</p>
    </div>
    <div class="works-row">
      <a
        v-for="w in works"
        :key="w.key"
        class="work-mini reveal"
        :href="w.href"
        target="_blank"
        rel="noopener"
      >
        <img :src="coverOf(w.cover)" :alt="`《${w.title}》封面`" loading="eager" decoding="async" />
        <span class="work-mini-title">{{ w.title }}</span>
        <span class="work-mini-meta">{{ w.genre.split(' · ')[0] }} · {{ w.words || w.chapters }}</span>
      </a>
    </div>
    <a class="btn btn-text more-link reveal" :href="withBase('/works')">全部作品 <i aria-hidden="true">›</i></a>
  </section>
</template>
