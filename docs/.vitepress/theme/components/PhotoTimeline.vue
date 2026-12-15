<script setup>
/**
 * 影像：按时间排的时间轴版式
 * - 不做分类筛选，按日期倒序分「天」，每天一条竖轨 + 一组画册节奏网格
 * - 图片用清单里的固有宽高占位，模糊底图先出，滚动不抖
 * - 灯箱只拉 1440 压缩图，并预取左右两张
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import manifest from '../../../../data/photos-manifest.json'

const props = defineProps({
  items: { type: Array, default: () => [] },
  days: { type: Array, default: () => [] },
  hint: { type: String, default: '' },
  cover: { type: String, default: '' },
  prefix: { type: String, default: '/' }
})

const coverUrl = computed(() =>
  props.cover ? props.prefix.replace(/\/+$/, '') + `/photos/opt/${props.cover}-1440.webp` : ''
)

const meta = (file) => manifest[file] || { w: 0, h: 0, widths: [960], blur: '' }

const isLocal = (file) => typeof file === 'string' && file.startsWith('/photos/')
const base = (file) => file.replace(/^\/photos\//, '').replace(/\.(jpe?g|png)$/i, '')

const optUrl = (file, w) => {
  if (!isLocal(file)) return file
  return `/photos/opt/${base(file)}-${w}.webp`
}
const avifUrl = (file, w) => {
  if (!isLocal(file)) return file
  return `/photos/opt/${base(file)}-${w}.avif`
}
const pickW = (file, w) => {
  const m = meta(file)
  return m.widths.includes(w) ? w : m.widths[m.widths.length - 1] || 960
}

const srcOf = (file, w = 960) => {
  return optUrl(file, pickW(file, w))
}

const srcSetOf = (file) => {
  if (!isLocal(file)) return ''
  const m = meta(file)
  return m.widths.map((w) => `${optUrl(file, w)} ${w}w`).join(', ')
}
const avifSrcSetOf = (file) => {
  if (!isLocal(file)) return ''
  const m = meta(file)
  return m.widths.map((w) => `${avifUrl(file, w)} ${w}w`).join(', ')
}

const ratioOf = (file) => {
  const m = meta(file)
  return m.w && m.h ? `${m.w} / ${m.h}` : '3 / 2'
}

const isLandscape = (file) => {
  const m = meta(file)
  return m.w >= m.h
}

const blurOf = (file) => meta(file).blur || ''

/* ---------- 按天分组 ---------- */

const dayMap = computed(() => {
  const label = new Map(props.days.map((d) => [d.date, d]))
  const groups = new Map()
  for (const it of props.items) {
    const date = it.date || '未标日期'
    if (!groups.has(date)) groups.set(date, [])
    groups.get(date).push(it)
  }
  return [...groups.entries()]
    .sort((a, b) => String(b[0]).localeCompare(String(a[0])))
    .map(([date, list]) => {
      const info = label.get(date) || {}
      return {
        date,
        label: info.label || '',
        note: info.note || '',
        items: list
      }
    })
})

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const weekdayOf = (date) => {
  const d = new Date(`${date}T00:00:00`)
  return Number.isNaN(d.getTime()) ? '' : WEEKDAYS[d.getDay()]
}
const mdOf = (date) => String(date).slice(5).replace('-', '.')
const yOf = (date) => String(date).slice(0, 4)

const total = computed(() => props.items.length)

/* 竖图构图偏上，裁切时保住人脸 */
const focalOf = (file) => (isLandscape(file) ? 'center 42%' : 'center 28%')

/* ---------- 灯箱 ---------- */

const flat = computed(() => dayMap.value.flatMap((d) => d.items.map((it) => ({ ...it, _day: d.date }))))
const lbIndex = ref(null)
const lbItem = computed(() => (lbIndex.value === null ? null : flat.value[lbIndex.value] || null))

const lockScroll = (on) => {
  if (typeof document !== 'undefined') document.documentElement.style.overflow = on ? 'hidden' : ''
}

const openLb = (file) => {
  const i = flat.value.findIndex((it) => it.file === file)
  if (i < 0) return
  lbIndex.value = i
  lockScroll(true)
  preload(i + 1)
  preload(i - 1)
}

const closeLb = () => {
  lbIndex.value = null
  lockScroll(false)
}

const step = (d) => {
  const n = flat.value.length
  if (!n || lbIndex.value === null) return
  lbIndex.value = (lbIndex.value + d + n) % n
  preload(lbIndex.value + 1)
  preload(lbIndex.value - 1)
}

const preloaded = new Set()
const preload = (i) => {
  const n = flat.value.length
  if (!n) return
  const item = flat.value[(i + n) % n]
  if (!item || preloaded.has(item.file)) return
  preloaded.add(item.file)
  const img = new Image()
  img.src = isLocal(item.file) ? avifUrl(item.file, pickW(item.file, 1440)) : item.file
}

const onKey = (e) => {
  if (lbIndex.value === null) return
  if (e.key === 'Escape') closeLb()
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'ArrowRight') step(1)
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  lockScroll(false)
})

watch(
  () => props.items,
  () => {
    if (lbIndex.value !== null) closeLb()
  }
)

/* ---------- 模糊底图淡入 ---------- */

const loaded = ref({})
const onLoad = (file) => {
  loaded.value[file] = true
}
const isLoaded = (file) => !!loaded.value[file]

onMounted(() => {
  // 已经缓存好的图直接算加载完成，避免等 load 事件
  for (const img of document.querySelectorAll('.pt-img')) {
    if (img.complete && img.naturalWidth > 0) onLoad(img.dataset.file || '')
  }
})
</script>

<template>
  <div class="pt">
    <div v-if="!total" class="pt-empty" :class="{ 'has-cover': coverUrl }">
      <picture v-if="coverUrl">
        <source type="image/avif" :srcset="coverUrl.replace(/\.webp$/, '.avif')" />
        <img class="pt-empty-cover" :src="coverUrl" alt="" loading="lazy" decoding="async" />
      </picture>
      <span v-if="coverUrl" class="pt-empty-veil" aria-hidden="true" />
      <div class="pt-empty-panel">
        <p class="pt-empty-title">这里还空着</p>
        <p v-if="hint" class="pt-empty-hint">{{ hint }}</p>
      </div>
    </div>

    <template v-else>
      <section v-for="(day, di) in dayMap" :key="day.date" class="pt-day">
        <header class="pt-head">
          <div class="pt-head-date">
            <span class="pt-year">{{ yOf(day.date) }}</span>
            <span class="pt-date">{{ mdOf(day.date) }}</span>
          </div>
          <div class="pt-head-meta">
            <span class="pt-week">{{ weekdayOf(day.date) }}</span>
            <span v-if="day.label" class="pt-label">{{ day.label }}</span>
            <span class="pt-count">{{ day.items.length }} 张</span>
          </div>
          <p v-if="day.note" class="pt-day-note">{{ day.note }}</p>
        </header>

        <div class="pt-grid">
          <figure
            v-for="(p, i) in day.items"
            :key="p.file"
            class="pt-item"
            :class="{ 'is-loaded': isLoaded(p.file), 'is-land': isLandscape(p.file) }"
          >
            <button type="button" class="pt-hit" :aria-label="`查看大图：${p.title || ''}`" @click="openLb(p.file)">
              <span
                class="pt-frame"
                :style="{
                  aspectRatio: ratioOf(p.file),
                  backgroundImage: blurOf(p.file) ? `url(${blurOf(p.file)})` : undefined
                }"
              >
                <picture>
                  <source
                    v-if="avifSrcSetOf(p.file)"
                    type="image/avif"
                    :srcset="avifSrcSetOf(p.file)"
                    sizes="(max-width: 760px) 92vw, (max-width: 1200px) 46vw, 360px"
                  />
                  <img
                    class="pt-img"
                    :data-file="p.file"
                    :src="srcOf(p.file, 960)"
                    :srcset="srcSetOf(p.file) || undefined"
                    sizes="(max-width: 760px) 92vw, (max-width: 1200px) 46vw, 360px"
                    :alt="p.title || ''"
                    :style="{ objectPosition: focalOf(p.file) }"
                    :loading="di === 0 && i < 3 ? 'eager' : 'lazy'"
                    :fetchpriority="di === 0 && i === 0 ? 'high' : undefined"
                    decoding="async"
                    @load="onLoad(p.file)"
                  />
                </picture>
                <span class="pt-zoom" aria-hidden="true">大图 ↗</span>
              </span>
            </button>
            <figcaption class="pt-cap">
              <span class="pt-cap-title">{{ p.title }}</span>
              <span class="pt-cap-meta">
                <time>{{ p.date }}</time>
                <template v-if="p.place"> · {{ p.place }}</template>
              </span>
              <span v-if="p.note" class="pt-cap-note">{{ p.note }}</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <Teleport to="body">
        <div v-if="lbItem" class="lb" role="dialog" aria-modal="true" @click.self="closeLb">
          <div class="lb-bar">
            <span class="lb-counter">{{ lbIndex + 1 }} / {{ flat.length }}</span>
            <button type="button" class="lb-close" aria-label="关闭" @click="closeLb">关闭 ×</button>
          </div>
          <button type="button" class="lb-step lb-prev" aria-label="上一张" @click="step(-1)">←</button>
          <figure class="lb-stage">
            <picture>
              <source v-if="isLocal(lbItem.file)" type="image/avif" :srcset="avifUrl(lbItem.file, pickW(lbItem.file, 1440))" />
              <img class="lb-img" :src="srcOf(lbItem.file, 1440)" :alt="lbItem.title || ''" decoding="async" />
            </picture>
            <figcaption class="lb-cap">
              <span class="lb-title">{{ lbItem.title }}</span>
              <span class="lb-meta">
                <time>{{ lbItem.date }}</time>
                <template v-if="lbItem.place"> · {{ lbItem.place }}</template>
              </span>
              <span v-if="lbItem.note" class="lb-note">{{ lbItem.note }}</span>
            </figcaption>
          </figure>
          <button type="button" class="lb-step lb-next" aria-label="下一张" @click="step(1)">→</button>
        </div>
      </Teleport>
    </template>
  </div>
</template>
