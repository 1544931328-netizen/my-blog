<script setup>
import { computed, onMounted, ref } from 'vue'
import { useData, useRoute } from 'vitepress'

const route = useRoute()
const { frontmatter } = useData()
const holder = ref(null)
const broken = ref(false)

// 只在单篇文章下挂评论：模块页、归档、标签、关于都不挂
const isPost = computed(() => /^\/journal\/[^/]+\/?$/.test(route.path))
const enabled = computed(() => isPost.value && frontmatter.value?.comments !== false)

onMounted(() => {
  if (!enabled.value) return

  // 只有「没装」「没配」这类硬错误才收起；「还没人评论」属于正常状态，不能藏
  window.addEventListener('message', (e) => {
    if (e.origin !== 'https://giscus.app') return
    const err = e.data && e.data.giscus && e.data.giscus.error
    if (err && /not installed|not configured|invalid/i.test(String(err))) broken.value = true
  })

  if (!holder.value || holder.value.querySelector('script')) return
  const s = document.createElement('script')
  s.src = 'https://giscus.app/client.js'
  s.async = true
  s.crossOrigin = 'anonymous'
  const attrs = {
    'data-repo': '1544931328-netizen/my-blog',
    'data-repo-id': 'R_kgDOWJjXHQ',
    'data-category': 'General',
    'data-category-id': 'DIC_kwDOWJjXHc4DM3tI',
    'data-mapping': 'pathname',
    'data-strict': '0',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': 'light',
    'data-lang': 'zh-CN',
    'data-loading': 'lazy'
  }
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v)
  holder.value.appendChild(s)
})
</script>

<template>
  <section v-if="enabled" class="comments">
    <div class="comments-label">留言</div>
    <p v-if="broken" class="comments-quiet">留言板还在路上，先看字吧。</p>
    <div v-show="!broken" ref="holder" class="giscus"></div>
  </section>
</template>
