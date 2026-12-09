<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const scrolled = ref(false)
const progress = ref(0)

const updateScroll = () => {
  const y = window.scrollY || document.documentElement.scrollTop || 0
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  scrolled.value = y > 120
  progress.value = Math.min(100, Math.max(0, Math.round((y / max) * 100)))
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  updateScroll()
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', updateScroll)
})
</script>

<template>
  <button
    type="button"
    class="btt"
    :class="{ 'is-scrolled': scrolled }"
    aria-label="回到顶部"
    title="回到顶部"
    @click="scrollToTop"
  >
    <span class="btt-progress" :style="{ width: progress + '%' }" aria-hidden="true" />
    <svg class="btt-icon" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
      <path d="M8 13V3M8 3L3.75 7.25M8 3L12.25 7.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="btt-label">顶部</span>
  </button>
</template>
