<script setup>
/**
 * 显影动效：只用一次 IntersectionObserver
 * 不再监听 scroll / resize，也不再挂 MutationObserver（那两样会让长页面滚动时反复量 DOM）
 */
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()

let io = null
let tick = null

const reveal = (el) => el.classList.add('is-in')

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
    { rootMargin: '120px 0px -4% 0px', threshold: 0.02 }
  )
  pending.forEach((el) => io.observe(el))
}

// 兜底：极少数节点观察器漏掉时，一次性补齐（只跑一次，不随滚动跑）
const flush = () => {
  for (const el of document.querySelectorAll('.reveal:not(.is-in)')) {
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight && r.bottom > 0) reveal(el)
  }
}

const sync = (delay = 0) => {
  clearTimeout(tick)
  tick = setTimeout(() => {
    collect()
    nextTick(() => {
      collect()
      flush()
    })
  }, delay)
}

onMounted(() => sync(0))

watch(
  () => route.path,
  () => {
    clearTimeout(tick)
    collect()
    flush()
    nextTick(() => {
      collect()
      flush()
      setTimeout(() => {
        collect()
        flush()
      }, 200)
    })
  }
)

onBeforeUnmount(() => {
  clearTimeout(tick)
  if (io) io.disconnect()
})
</script>

<template>
  <div class="rv-runner" aria-hidden="true"></div>
</template>
