<script setup>
const props = defineProps({
  kind: { type: String, default: 'list' },
  items: { type: Array, default: () => [] },
  hint: { type: String, default: '' }
})

const sortByDate = (arr) =>
  [...arr].sort((a, b) => String(b.date || b.published || '').localeCompare(String(a.date || a.published || '')))

const rows = () => sortByDate(props.items)

const mediaSrc = (v) => {
  if (v.type === 'bilibili') return `https://player.bilibili.com/player.html?bvid=${v.id}&page=1&high_quality=1&autoplay=0`
  if (v.type === 'youtube') return `https://www.youtube.com/embed/${v.id}`
  return v.src || ''
}

const isAudio = (v) => v.type === 'audio' || /\.(mp3|wav|m4a|ogg|flac)$/i.test(v.src || '')
const titleOf = (it) => it.title || it.name || (it.text ? it.text.slice(0, 24) : '无题')
</script>

<template>
  <div class="ml">
    <div v-if="!rows().length" class="ml-empty">
      <p class="ml-empty-title">这里还空着</p>
      <p v-if="hint" class="ml-empty-hint">{{ hint }}</p>
    </div>

    <!-- 列表：美学笔记、知识库 -->
    <div v-else-if="kind === 'list'" class="ml-list">
      <article v-for="(it, i) in rows()" :key="i" class="ml-row reveal">
        <div class="ml-row-body">
          <time v-if="it.date" class="ml-date">{{ it.date }}</time>
          <h3 class="ml-row-title">
            <a v-if="it.link" :href="it.link">{{ titleOf(it) }}</a>
            <template v-else>{{ titleOf(it) }}</template>
          </h3>
          <p v-if="it.summary" class="ml-row-sum">{{ it.summary }}</p>
          <p v-else-if="it.text" class="ml-row-sum">{{ it.text }}</p>
          <p v-if="it.tags && it.tags.length" class="ml-tags">
            <span v-for="t in it.tags" :key="t">{{ t }}</span>
          </p>
        </div>
      </article>
    </div>

    <!-- 图片墙 -->
    <div v-else-if="kind === 'gallery'" class="ml-gallery">
      <figure v-for="(p, i) in rows()" :key="i" class="ml-figure reveal">
        <a :href="p.file" target="_blank" rel="noopener" class="ml-figure-link">
          <img :src="p.file" :alt="p.title || ''" loading="lazy" />
        </a>
        <figcaption class="ml-cap">
          <span class="ml-cap-title">{{ p.title }}</span>
          <span class="ml-cap-meta">
            <time v-if="p.date">{{ p.date }}</time>
            <template v-if="p.place"> · {{ p.place }}</template>
          </span>
          <span v-if="p.note" class="ml-cap-note">{{ p.note }}</span>
        </figcaption>
      </figure>
    </div>

    <!-- 视频 -->
    <div v-else-if="kind === 'media'" class="ml-media">
      <article v-for="(v, i) in rows()" :key="i" class="ml-media-item reveal">
        <div v-if="isAudio(v)" class="ml-sound">
          <audio :src="mediaSrc(v)" controls preload="metadata"></audio>
        </div>
        <div v-else class="ml-frame">
          <video v-if="v.type === 'local'" :src="mediaSrc(v)" :poster="v.poster || undefined" controls preload="metadata"></video>
          <iframe
            v-else
            :src="mediaSrc(v)"
            loading="lazy"
            scrolling="no"
            frameborder="0"
            allowfullscreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          ></iframe>
        </div>
        <div class="ml-media-body">
          <h3 class="ml-row-title">{{ v.title }}</h3>
          <p class="ml-meta">
            <time v-if="v.date">{{ v.date }}</time>
            <template v-if="v.summary"> · {{ v.summary }}</template>
          </p>
        </div>
      </article>
    </div>

    <!-- 卡片：品推 -->
    <div v-else class="ml-grid">
      <article v-for="(it, i) in rows()" :key="i" class="ml-card reveal">
        <a v-if="it.image" class="ml-card-media" :href="it.url || it.image" target="_blank" rel="noopener">
          <img :src="it.image" :alt="titleOf(it)" loading="lazy" />
        </a>
        <div class="ml-card-body">
          <div class="ml-card-head">
            <h3 class="ml-row-title">
              <a v-if="it.url" :href="it.url" target="_blank" rel="noopener">{{ titleOf(it) }}</a>
              <template v-else>{{ titleOf(it) }}</template>
            </h3>
            <span v-if="it.price" class="ml-price">{{ it.price }}</span>
          </div>
          <p class="ml-meta">
            <time v-if="it.date">{{ it.date }}</time>
            <template v-if="it.place"> · {{ it.place }}</template>
          </p>
          <p v-if="it.comment || it.note" class="ml-row-sum">{{ it.comment || it.note }}</p>
          <p v-if="it.tags && it.tags.length" class="ml-tags">
            <span v-for="t in it.tags" :key="t">{{ t }}</span>
          </p>
        </div>
      </article>
    </div>
  </div>
</template>
