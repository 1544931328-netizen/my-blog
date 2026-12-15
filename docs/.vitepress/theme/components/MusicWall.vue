<script setup>
/**
 * 音乐墙：网易云 + QQ 音乐
 * - 网易云：点「播放」就在卡片里挂官方外链播放器，直接听
 * - QQ 音乐：官方外链播放器已经下线（iframe 直接 404），
 *   所以不硬塞一个放不出来的播放器，按钮直接把人送到 QQ 音乐页面 / 客户端
 * - 播放器按需挂载：没点之前不加载任何第三方 iframe
 * - 每条数据：title / artist / platform(netease|qq) / id / link / cover / date / note
 *   id 留空时会从 link 里猜；短链猜不出来就写进 id
 */
import { computed, ref } from 'vue'

const props = defineProps({
  items: { type: Array, default: () => [] },
  hint: { type: String, default: '' },
  cover: { type: String, default: '' },
  prefix: { type: String, default: '/' }
})

const playing = ref('')

const base = computed(() => props.prefix.replace(/\/+$/, ''))

// 空态题图用大图，卡片封面用小图
const emptyCover = computed(() => (props.cover ? `${base.value}/photos/opt/${props.cover}-1440.webp` : ''))
const coverUrl = (name) => (name ? `${base.value}/photos/opt/${name}-480.webp` : '')
const coverAvif = (name) => (name ? `${base.value}/photos/opt/${name}-480.avif` : '')

const LABELS = { netease: '网易云', qq: 'QQ 音乐' }

const resolve = (it) => {
  const link = String(it.link || '')
  const platform = it.platform || (/qq\.com/i.test(link) ? 'qq' : 'netease')
  let id = String(it.id || '')
  if (!id) {
    id =
      platform === 'qq'
        ? (link.match(/songmid=([0-9A-Za-z]+)/) || [])[1] || ''
        : (link.match(/[?&#/]id=(\d+)/) || link.match(/song\/(\d+)/) || [])[1] || ''
  }

  // 网易云：官方外链播放器（type=2 单曲 / 0 歌单）
  const player =
    platform === 'netease' && id
      ? `https://music.163.com/outchain/player?id=${id}&type=${/playlist/i.test(link) ? 0 : 2}&auto=1&height=66`
      : ''

  // 跳转地址：QQ 音乐走 H5 播放页（手机上会拉起客户端），网易云用原分享链接
  const open =
    platform === 'qq'
      ? `https://i.y.qq.com/v8/playsong.html?songmid=${id}`
      : link.replace('music.163.com/#/', 'music.163.com/') || `https://music.163.com/song?id=${id}`

  return { platform, id, player, open, label: LABELS[platform] || '音乐' }
}

const keyOf = (it) => String(it.id || it.link || it.title || '')

const rows = computed(() =>
  [...props.items]
    .map((it) => ({ ...it, _r: resolve(it) }))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
)

const toggle = (it) => {
  const k = keyOf(it)
  playing.value = playing.value === k ? '' : k
}
</script>

<template>
  <div class="mw">
    <div v-if="!rows.length" class="mw-empty" :class="{ 'has-cover': emptyCover }">
      <picture v-if="emptyCover">
        <source type="image/avif" :srcset="emptyCover.replace(/\.webp$/, '.avif')" />
        <img class="mw-empty-cover" :src="emptyCover" alt="" loading="lazy" decoding="async" />
      </picture>
      <span v-if="emptyCover" class="mw-empty-veil" aria-hidden="true" />
      <div class="mw-empty-panel">
        <p class="mw-empty-title">这里还空着</p>
        <p class="mw-empty-hint">{{ hint || '把网易云或 QQ 音乐的分享链接发过来，会出现在这里。' }}</p>
      </div>
    </div>

    <ul v-else class="mw-list">
      <li
        v-for="(it, i) in rows"
        :key="keyOf(it) || i"
        class="mw-card"
        :class="{ 'is-playing': playing === keyOf(it) }"
      >
        <div class="mw-head">
          <span class="mw-index">{{ String(i + 1).padStart(2, '0') }}</span>
          <picture v-if="coverUrl(it.cover)">
            <source type="image/avif" :srcset="coverAvif(it.cover)" />
            <img
              class="mw-cover"
              :src="coverUrl(it.cover)"
              :alt="`${it.title || '歌曲'} 封面`"
              width="56"
              height="56"
              loading="lazy"
              decoding="async"
            />
          </picture>
          <div class="mw-meta">
            <p class="mw-title">{{ it.title || it._r.label }}</p>
            <p class="mw-sub">
              <span v-if="it.artist">{{ it.artist }}</span>
              <span class="mw-tag">{{ it._r.label }}</span>
              <span v-if="it.date" class="mw-date">{{ it.date }}</span>
            </p>
          </div>

          <button
            v-if="it._r.player"
            type="button"
            class="mw-play"
            :aria-pressed="playing === keyOf(it)"
            :aria-label="playing === keyOf(it) ? '收起播放器' : '播放'"
            @click="toggle(it)"
          >
            <span class="mw-play-icon" aria-hidden="true">{{ playing === keyOf(it) ? '×' : '▶' }}</span>
            <span class="mw-play-text">{{ playing === keyOf(it) ? '收起' : '播放' }}</span>
          </button>

          <a v-else class="mw-play" :href="it._r.open" target="_blank" rel="noopener">
            <span class="mw-play-icon" aria-hidden="true">▶</span>
            <span class="mw-play-text">去听</span>
          </a>
        </div>

        <p v-if="it.note" class="mw-note">{{ it.note }}</p>

        <div v-if="playing === keyOf(it) && it._r.player" class="mw-player">
          <iframe
            class="mw-frame"
            :src="it._r.player"
            :title="`${it.title || '音乐'} 播放器`"
            loading="lazy"
            allow="autoplay"
            frameborder="0"
          />
        </div>

        <p v-if="!it._r.player" class="mw-tip">QQ 音乐不给外链播放器，站内放不了，点上面的按钮去 QQ 音乐听。</p>

        <a v-if="it._r.player" class="mw-open" :href="it._r.open" target="_blank" rel="noopener">在网易云打开 ↗</a>
      </li>
    </ul>
  </div>
</template>
