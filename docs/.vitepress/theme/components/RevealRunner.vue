<script setup>
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()

let io = null
let mo = null
let tick = null

const reveal = (el) => el.classList.add('is-in')

// 兜底：已经在视口里的元素直接显示，避免观察器漏掉（SPA 切页后新增的节点最容易被漏）
const flush = () => {
  for (const el of document.querySelectorAll('.reveal:not(.is-in)')) {
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight * 0.98 && r.bottom > 0) reveal(el)
  }
}

const collect = () => {
  const root = document.documentElement
  if (!('IntersectionObserver' in window)) {
    root.classList.remove('rv-ready')
    return
  }
  root.classList.add('rv-ready')

  const pending = [...document.querySelectorAll('.reveal:not(.is-in)')]
  if (!pending.length) return
  if (io) io.disconnect()
  io = new IntersectionObserver(
    (entries) => {
      for (const item of entries) {
        if (item.isIntersecting) {
          reveal(item.target)
          io.unobserve(item.target)
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
  )
  pending.forEach((el) => io.observe(el))
}

const sync = (delay = 80) => {
  clearTimeout(tick)
  tick = setTimeout(() => {
    collect()
    nextTick(() => setTimeout(flush, 260))
  }, delay)
}

onMounted(() => {
  sync(0)

  // 视口变化时补一次
  window.addEventListener('scroll', flush, { passive: true })
  window.addEventListener('resize', flush)

  // SPA 切页 / 列表渲染出新卡片时，节点会不断冒出来，用监听兜住
  mo = new MutationObserver(() => {
    if (!document.querySelector('.reveal:not(.is-in)')) return
    sync(60)
  })
  mo.observe(document.getElementById('app') || document.body, { childList: true, subtree: true })
})

watch(
  () => route.path,
  () => {
    clearTimeout(tick)
    collect()
    flush()
    nextTick(() => {
      collect()
      flush()
      setTimeout(flush, 120)
    })
  }
)

onBeforeUnmount(() => {
  clearTimeout(tick)
  if (io) io.disconnect()
  if (mo) mo.disconnect()
  window.removeEventListener('scroll', flush)
  window.removeEventListener('resize', flush)
})
</script>

<template>
  <div class="rv-runner" aria-hidden="true"></div>
</template>
