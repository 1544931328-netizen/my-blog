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
  if (v.type === 'netease') return `https://music.163.com/outchain/player?type=2&id=${v.id}&auto=0&height=66`
  return v.src || ''
}

const isMusic = (v) => v.type === 'netease'
const isAudio = (v) => v.type === 'audio' || /\.(mp3|wav|m4a|ogg|flac)$/i.test(v.src || '')

const titleOf = (it) => it.title || it.name || (it.text ? it.text.slice(0, 24) : '无题')
</script>

<template>
  <div class="ml">
    <div v-if="!rows().length" class="ml-empty">
      <p class="ml-empty-title">此间尚空</p>
      <p v-if="hint" class="ml-empty-hint">{{ hint }}</p>
    </div>

    <!-- 文章式列表：小说、心得 -->
    <ol v-else-if="kind === 'list'" class="ml-list">
      <li v-for="(it, i) in rows()" :key="i" class="ml-list-item">
        <time class="ml-date">{{ it.date }}</time>
        <div class="ml-body">
          <h3 class="ml-title">
            <a v-if="it.link" :href="it.link">{{ titleOf(it) }}</a>
            <template v-else>{{ titleOf(it) }}</template>
            <span v-if="it.status" class="ml-status">{{ it.status }}</span>
          </h3>
          <p v-if="it.summary" class="ml-summary">{{ it.summary }}</p>
          <p v-else-if="it.text" class="ml-summary">{{ it.text }}</p>
          <p v-if="it.tags && it.tags.length" class="ml-tags">
            <span v-for="t in it.tags" :key="t">{{ t }}</span>
          </p>
        </div>
      </li>
    </ol>

    <!-- 影像：摄影、日常图 -->
    <div v-else-if="kind === 'gallery'" class="ml-gallery">
      <figure v-for="(p, i) in rows()" :key="i" class="ml-figure">
        <a :href="p.file" target="_blank" rel="noopener">
          <img :src="p.file" :alt="p.title || ''" loading="lazy" />
        </a>
        <figcaption>
          <span class="ml-cap-title">{{ p.title }}</span>
          <span class="ml-cap-meta">
            <time v-if="p.date">{{ p.date }}</time>
            <template v-if="p.place"> · {{ p.place }}</template>
          </span>
          <span v-if="p.note" class="ml-cap-note">{{ p.note }}</span>
        </figcaption>
      </figure>
    </div>

    <!-- 影音：视频、音乐 -->
    <div v-else-if="kind === 'media'" class="ml-media">
      <article v-for="(v, i) in rows()" :key="i" class="ml-media-item">
        <div v-if="isMusic(v)" class="ml-audio">
          <iframe :src="mediaSrc(v)" frameborder="0" allow="autoplay" loading="lazy"></iframe>
        </div>
        <div v-else-if="isAudio(v)" class="ml-sound">
          <audio :src="mediaSrc(v)" controls preload="metadata" class="ml-sound-player"></audio>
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
          <h3 class="ml-title">{{ v.title }}</h3>
          <p class="ml-meta">
            <time v-if="v.date">{{ v.date }}</time>
            <template v-if="v.artist"> · {{ v.artist }}</template>
            <template v-if="v.source"> · {{ v.source }}</template>
          </p>
          <p v-if="v.summary || v.note" class="ml-summary">{{ v.summary || v.note }}</p>
        </div>
      </article>
    </div>

    <!-- 卡片：打卡点、器物、游戏 -->
    <div v-else class="ml-grid">
      <article v-for="(it, i) in rows()" :key="i" class="ml-card">
        <a v-if="it.image" class="ml-card-media" :href="it.url || it.file || it.image" target="_blank" rel="noopener">
          <img :src="it.image" :alt="titleOf(it)" loading="lazy" />
        </a>
        <div class="ml-card-body">
          <div class="ml-card-head">
            <h3 class="ml-title">
              <a v-if="it.url" :href="it.url" target="_blank" rel="noopener">{{ titleOf(it) }}</a>
              <template v-else>{{ titleOf(it) }}</template>
            </h3>
            <span v-if="it.price" class="ml-price">{{ it.price }}</span>
          </div>
          <p class="ml-meta">
            <time v-if="it.date">{{ it.date }}</time>
            <template v-if="it.place"> · {{ it.place }}</template>
            <template v-if="it.platform"> · {{ it.platform }}</template>
            <template v-if="it.by"> · {{ it.by }}</template>
          </p>
          <p v-if="it.comment || it.note" class="ml-summary">{{ it.comment || it.note }}</p>
          <p v-if="it.tags && it.tags.length" class="ml-tags">
            <span v-for="t in it.tags" :key="t">{{ t }}</span>
          </p>
        </div>
      </article>
    </div>
  </div>
</template>
