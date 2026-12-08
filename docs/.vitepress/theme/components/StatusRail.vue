<script setup>
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useData, useRoute } from 'vitepress'

const { theme } = useData()
const route = useRoute()

const status = computed(() => theme.value.status || null)
const show = computed(() => {
  if (!status.value) return false
  const p = route.path.replace(/\/+$/, '') || '/'
  return p !== '' && p !== '/' && p !== '/index.html'
})

const mmdd = (d) => (d ? d.slice(5).replace('-', '.') : '')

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
    <p class="sr-label">状态</p>
    <dl class="sr-rows">
      <div v-if="status.updated" class="sr-row">
        <dt>更新</dt>
        <dd>{{ mmdd(status.updated) }}</dd>
      </div>
      <div class="sr-row">
        <dt>日志</dt>
        <dd>{{ status.counts.posts }} 篇</dd>
      </div>
      <div class="sr-row">
        <dt>图片</dt>
        <dd>{{ status.counts.images }} 张</dd>
      </div>
      <div v-if="status.writing" class="sr-row">
        <dt>在写</dt>
        <dd>{{ status.writing }}</dd>
      </div>
      <div v-if="status.reading" class="sr-row">
        <dt>在读</dt>
        <dd>{{ status.reading }}</dd>
      </div>
    </dl>
    <div class="sr-links">
      <a class="sr-pill" href="/feed.xml">订阅</a>
      <a class="sr-pill" href="/now">现在</a>
    </div>
  </aside>
</template>
