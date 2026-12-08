<script setup>
import { onMounted, watch, nextTick } from 'vue'

let io = null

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
          item.target.classList.add('is-in')
          io.unobserve(item.target)
        }
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
  )
  pending.forEach((el) => io.observe(el))
}

onMounted(() => {
  collect()
  // 字体/图片加载会改变布局，稍后再补一次
  setTimeout(collect, 400)
})

watch(
  () => location.pathname,
  () => nextTick(() => setTimeout(collect, 120))
)
</script>

<template>
  <div class="rv-runner" aria-hidden="true"></div>
</template>
