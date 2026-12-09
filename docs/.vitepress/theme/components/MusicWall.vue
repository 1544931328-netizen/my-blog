<script setup>
/**
 * 音乐：网易云分享墙
 * - 每条只存一个分享链接，点一下就在卡片里直接播（网易云官方外链播放器）
 * - 播放器按需挂载：没点之前不加载任何第三方 iframe
 */
import { computed, ref } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  hint: { type: String, default: '' },
  cover: { type: String, default: '' },
  prefix: { type: String, default: '/' }
})

const playing = ref('')

const coverUrl = computed(() =>
  props.cover ? props.prefix.replace(/\/+$/, '') + `/photos/opt/${props.cover}-1440.webp` : ''
)

const parse = (link) => {
  const raw = String(link || '')
  const id = (raw.match(/[?&#/]id=(\d+)/) || raw.match(/song\/(\d+)/) || [])[1] || ''
  const isPlaylist = /playlist/i.test(raw)
  return { id, type: isPlaylist ? 0 : 2 }
}

const playerUrl = (link) => {
  const { id, type } = parse(link)
  if (!id) return ''
  return `https://music.163.com/outchain/player?id=${id}&type=${type}&auto=1&height=66`
}

const openUrl = (link) => String(link || '').replace('music.163.com/#/', 'music.163.com/')

const rows = computed(() =>
  [...props.items].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
)

const toggle = (link) => {
  playing.value = playing.value === link ? '' : link
}
</script>

<template>
  <div class="mw">
    <div v-if="!rows.length" class="mw-empty" :class="{ 'has-cover': coverUrl }">
      <img v-if="coverUrl" class="mw-empty-cover" :src="coverUrl" alt="" loading="lazy" decoding="async" />
      <span v-if="coverUrl" class="mw-empty-veil" aria-hidden="true" />
      <div class="mw-empty-panel">
        <p class="mw-empty-title">这里还空着</p>
        <p class="mw-empty-hint">{{ hint || '把网易云的分享链接发过来，会出现在这里，点一下就能听。' }}</p>
      </div>
    </div>

    <ul v-else class="mw-list">
      <li v-for="(it, i) in rows" :key="it.link || i" class="mw-card" :class="{ 'is-playing': playing === it.link }">
        <div class="mw-head">
          <span class="mw-index">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="mw-meta">
            <p class="mw-title">{{ it.title || '网易云音乐' }}</p>
            <p class="mw-sub">
              <span v-if="it.artist">{{ it.artist }}</span>
              <span v-if="it.date" class="mw-date">{{ it.date }}</span>
            </p>
          </div>
          <button
            type="button"
            class="mw-play"
            :aria-pressed="playing === it.link"
            :aria-label="playing === it.link ? '收起播放器' : '播放'"
            @click="toggle(it.link)"
          >
            <span class="mw-play-icon" aria-hidden="true">{{ playing === it.link ? '×' : '▶' }}</span>
            <span class="mw-play-text">{{ playing === it.link ? '收起' : '播放' }}</span>
          </button>
        </div>

        <p v-if="it.note" class="mw-note">{{ it.note }}</p>

        <div v-if="playing === it.link" class="mw-player">
          <iframe
            class="mw-frame"
            :src="playerUrl(it.link)"
            title="网易云音乐播放器"
            loading="lazy"
            allow="autoplay"
            frameborder="0"
          />
        </div>

        <a class="mw-open" :href="openUrl(it.link)" target="_blank" rel="noopener">在网易云打开 ↗</a>
      </li>
    </ul>
  </div>
</template>
