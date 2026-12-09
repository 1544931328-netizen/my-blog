<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  kind: { type: String, default: 'list' },
  items: { type: Array, default: () => [] },
  hint: { type: String, default: '' },
  base: { type: String, default: '' },
  prefix: { type: String, default: '/' }
})

const activeTag = ref('')

const sortByDate = (arr) =>
  [...arr].sort((a, b) => String(b.date || b.published || '').localeCompare(String(a.date || a.published || '')))

const titleOf = (it) => it.title || it.name || (it.text ? it.text.slice(0, 24) : '无题')

const mediaSrc = (v) => {
  if (v.type === 'bilibili') return `https://player.bilibili.com/player.html?bvid=${v.id}&page=1&high_quality=1&autoplay=0`
  if (v.type === 'youtube') return `https://www.youtube.com/embed/${v.id}`
  return v.src || ''
}

const isAudio = (v) => v.type === 'audio' || /\.(mp3|wav|m4a|ogg|flac)$/i.test(v.src || '')

const join = (p) => props.prefix.replace(/\/+$/, '') + p

/* 本地图片走优化后的多尺寸 webp，列表里只拉小图 */
const isLocalPhoto = (file) => typeof file === 'string' && file.startsWith('/photos/')
const optUrl = (file, w) => {
  if (!isLocalPhoto(file)) return file
  const base = file.replace(/^\/photos\//, '').replace(/\.(jpe?g|png)$/i, '')
  return `/photos/opt/${base}-${w}.webp`
}
const srcSetOf = (file) =>
  isLocalPhoto(file) ? `${optUrl(file, 480)} 480w, ${optUrl(file, 960)} 960w` : ''
const srcOf = (file) => (isLocalPhoto(file) ? optUrl(file, 960) : file)

const detailLink = (it) => {
  if (it.link) return join(it.link)
  if (!it.slug) return ''
  return join(`${props.base}/${it.slug}`)
}

const allTags = computed(() => {
  const map = new Map()
  for (const it of props.items) {
    for (const t of it.tags || []) map.set(t, (map.get(t) || 0) + 1)
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1])
})

const filtered = computed(() =>
  activeTag.value ? props.items.filter((it) => (it.tags || []).includes(activeTag.value)) : props.items
)

const rows = () => sortByDate(filtered.value)

/* ---------- 图片灯箱 ---------- */

const lbIndex = ref(null)
const galleryItems = computed(() => sortByDate(filtered.value))

const openLb = (i) => {
  if (props.kind !== 'gallery') return
  lbIndex.value = i
  if (typeof document !== 'undefined') document.documentElement.style.overflow = 'hidden'
}
const closeLb = () => {
  lbIndex.value = null
  if (typeof document !== 'undefined') document.documentElement.style.overflow = ''
}
const step = (d) => {
  const n = galleryItems.value.length
  if (!n || lbIndex.value === null) return
  lbIndex.value = (lbIndex.value + d + n) % n
}

watch(
  () => props.items,
  () => {
    if (lbIndex.value !== null && lbIndex.value >= props.items.length) closeLb()
  }
)

const onKey = (e) => {
  if (lbIndex.value === null) return
  if (e.key === 'Escape') closeLb()
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'ArrowRight') step(1)
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (typeof document !== 'undefined') document.documentElement.style.overflow = ''
})

const lbItem = computed(() => (lbIndex.value === null ? null : galleryItems.value[lbIndex.value] || null))
</script>

<template>
  <div class="ml">
    <div v-if="allTags.length" class="ml-filters" role="group" aria-label="按标签筛选">
      <button type="button" class="chip" :class="{ 'is-active': !activeTag }" @click="activeTag = ''">
        全部<span class="chip-count">{{ items.length }}</span>
      </button>
      <button
        v-for="[t, c] in allTags"
        :key="t"
        type="button"
        class="chip"
        :class="{ 'is-active': activeTag === t }"
        @click="activeTag = activeTag === t ? '' : t"
      >
        {{ t }}<span class="chip-count">{{ c }}</span>
      </button>
    </div>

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
            <a v-if="detailLink(it)" :href="detailLink(it)">{{ titleOf(it) }}</a>
            <template v-else>{{ titleOf(it) }}</template>
          </h3>
          <p v-if="it.summary" class="ml-row-sum">{{ it.summary }}</p>
          <p v-else-if="it.text" class="ml-row-sum">{{ it.text }}</p>
          <p v-if="it.tags && it.tags.length" class="ml-tags">
            <span v-for="t in it.tags" :key="t">{{ t }}</span>
          </p>
        </div>
        <a v-if="detailLink(it)" class="ml-row-go" :href="detailLink(it)" :aria-label="`阅读：${titleOf(it)}`">阅读 →</a>
      </article>
    </div>

    <!-- 图片墙（点击开灯箱） -->
    <div v-else-if="kind === 'gallery'" class="ml-gallery">
      <figure v-for="(p, i) in rows()" :key="i" class="ml-figure reveal">
        <a :href="p.file" class="ml-figure-link" @click.prevent="openLb(i)">
          <img
            :src="srcOf(p.file)"
            :srcset="srcSetOf(p.file) || undefined"
            sizes="(max-width: 640px) 92vw, (max-width: 1000px) 45vw, 360px"
            :alt="p.title || ''"
            loading="lazy"
            decoding="async"
          />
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
          <video
            v-if="v.type === 'local'"
            :src="mediaSrc(v)"
            :poster="v.poster || undefined"
            :preload="v.poster ? 'none' : 'metadata'"
            controls
            playsinline
          ></video>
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
          <h3 class="ml-row-title">
            <a v-if="detailLink(v)" :href="detailLink(v)">{{ v.title }}</a>
            <template v-else>{{ v.title }}</template>
          </h3>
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
        <a v-if="it.image" class="ml-card-media" :href="detailLink(it) || it.image">
          <img
            :src="srcOf(it.image)"
            :srcset="srcSetOf(it.image) || undefined"
            sizes="(max-width: 640px) 92vw, (max-width: 1000px) 46vw, 540px"
            :alt="titleOf(it)"
            loading="lazy"
            decoding="async"
          />
        </a>
        <div class="ml-card-body">
          <div class="ml-card-head">
            <h3 class="ml-row-title">
              <a v-if="detailLink(it)" :href="detailLink(it)">{{ titleOf(it) }}</a>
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

    <!-- 画廊灯箱 -->
    <Teleport to="body">
      <div v-if="lbItem" class="lb" role="dialog" aria-modal="true" @click.self="closeLb">
        <div class="lb-bar">
          <span class="lb-counter">{{ lbIndex + 1 }} / {{ galleryItems.length }}</span>
          <button type="button" class="lb-close" aria-label="关闭" @click="closeLb">关闭 ×</button>
        </div>
        <button type="button" class="lb-step lb-prev" aria-label="上一张" @click="step(-1)">←</button>
        <figure class="lb-stage">
          <img class="lb-img" :src="lbItem.file" :alt="lbItem.title || ''" />
          <figcaption class="lb-cap">
            <span class="lb-title">{{ lbItem.title }}</span>
            <span class="lb-meta"><time v-if="lbItem.date">{{ lbItem.date }}</time><template v-if="lbItem.place"> · {{ lbItem.place }}</template></span>
          </figcaption>
        </figure>
        <button type="button" class="lb-step lb-next" aria-label="下一张" @click="step(1)">→</button>
      </div>
    </Teleport>
  </div>
</template>
