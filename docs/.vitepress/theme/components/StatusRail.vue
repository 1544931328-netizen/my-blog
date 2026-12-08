<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useData, useRoute } from 'vitepress'

const { theme } = useData()
const route = useRoute()

const status = computed(() => theme.value.status || null)
const show = computed(() => {
  if (!status.value) return false
  const p = route.path.replace(/\/+$/, '') || '/'
  return !['', '/', '/index.html', '/home', '/home/index.html', '/works', '/works/index.html'].includes(p)
})

const mmdd = (d) => (d ? d.slice(5).replace('-', '.') : '—')

const stats = computed(() => {
  const c = status.value?.counts || {}
  return [
    { k: '日志', v: c.posts || 0, u: '篇' },
    { k: '图片', v: c.images || 0, u: '张' },
    { k: '视频', v: c.videos || 0, u: '段' },
    { k: '品推', v: c.picks || 0, u: '件' }
  ]
})

const volumes = computed(() => {
  const list = status.value?.writingVolumes
  return Array.isArray(list) ? list.filter((v) => v && v.name) : []
})

/* 站名点击兜底：已在首页就回顶部；否则路由没接管时直接跳转 */
const onNavClick = (e) => {
  const a = e.target.closest && e.target.closest('.VPNavBarTitle a')
  if (!a) return
  if (location.pathname === '/' || location.pathname === '') {
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const from = location.pathname
  setTimeout(() => {
    if (location.pathname === from) location.assign(a.getAttribute('href') || '/')
  }, 700)
}

onMounted(() => document.addEventListener('click', onNavClick))
onBeforeUnmount(() => document.removeEventListener('click', onNavClick))
</script>

<template>
  <aside v-if="show" class="sr" aria-label="站点状态">
    <div class="sr-head">
      <p class="sr-label">状态</p>
      <p class="sr-date">{{ mmdd(status.updated) }}</p>
    </div>

    <div class="sr-grid">
      <div v-for="s in stats" :key="s.k" class="sr-cell">
        <span class="sr-k">{{ s.k }}</span>
        <span class="sr-v">{{ s.v }}<i class="sr-u">{{ s.u }}</i></span>
      </div>
    </div>

    <div v-if="status.writing" class="sr-block">
      <div class="sr-line">
        <span class="sr-k">在写</span>
        <span class="sr-pct">{{ status.writingPct }}%</span>
      </div>
      <p class="sr-t">{{ status.writing }}</p>
      <div v-if="volumes.length" class="sr-vols">
        <div v-for="v in volumes" :key="v.name" class="sr-vol">
          <div class="sr-vol-head">
            <span class="sr-vol-name">{{ v.name }}</span>
            <span class="sr-vol-pct">{{ v.pct }}%</span>
          </div>
          <div class="sr-bar"><i :style="{ width: v.pct + '%' }" /></div>
        </div>
      </div>
      <div v-else class="sr-bar"><i :style="{ width: status.writingPct + '%' }" /></div>
    </div>

    <div v-if="status.reading" class="sr-block">
      <div class="sr-line">
        <span class="sr-k">在读</span>
        <span class="sr-pct">{{ status.readingPct }}%</span>
      </div>
      <p class="sr-t">{{ status.reading }}</p>
      <div class="sr-bar"><i :style="{ width: status.readingPct + '%' }" /></div>
    </div>

    <div v-if="status.latest" class="sr-block sr-block-last">
      <div class="sr-line">
        <span class="sr-k">最近</span>
        <span class="sr-pct">{{ status.latest.kind }} · {{ mmdd(status.latest.date) }}</span>
      </div>
      <a class="sr-t sr-link" :href="status.latest.href">{{ status.latest.title }}</a>
    </div>

    <div class="sr-foot">
      <span class="sr-week">本周 {{ status.week }} 条</span>
      <div class="sr-links">
        <a class="sr-pill" href="/feed.xml">订阅</a>
        <a class="sr-pill" href="/now">现在</a>
      </div>
    </div>
  </aside>
</template>
