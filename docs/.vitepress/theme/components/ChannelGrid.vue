<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import channels from '../../../../data/channels.json'

const copied = ref('')

const copyText = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    copied.value = text
    setTimeout(() => {
      if (copied.value === text) copied.value = ''
    }, 1800)
  } catch {
    copied.value = ''
  }
}
</script>

<template>
  <div class="desk-ai-strip">
    <div class="desk-ai-copy">
      <span class="desk-ai-label">ASK</span>
      <strong>站内 AI</strong>
      <span>关于这个站、这些文章，或者随便什么问题，都可以问。</span>
    </div>
    <a class="desk-ai-link" :href="withBase('/ask')">去问 AI <i aria-hidden="true">→</i></a>
  </div>

  <div class="desk-grid">
    <article v-for="c in channels.channels" :key="c.key" class="desk-card" :class="`is-${c.key}`">
      <div class="desk-top">
        <span class="desk-en">{{ c.en }}</span>
        <span v-if="c.badge" class="desk-badge">{{ c.badge }}</span>
      </div>

      <div class="desk-head-row">
        <div class="desk-head-copy">
          <h2 class="desk-name">{{ c.name }}</h2>
          <p class="desk-handle">{{ c.handle }}</p>
        </div>
        <figure v-if="c.qr" class="desk-qr">
          <img :src="c.qr" :alt="`${c.name}二维码`" loading="lazy" />
          <figcaption v-if="c.qrCaption">{{ c.qrCaption }}</figcaption>
        </figure>
      </div>
      <p class="desk-desc">{{ c.desc }}</p>

      <div class="desk-actions">
        <a
          class="desk-btn desk-btn-primary"
          :href="c.primary.url"
          :target="c.primary.external ? '_blank' : undefined"
          :rel="c.primary.external ? 'noopener' : undefined"
        >
          {{ c.primary.label }}<i aria-hidden="true">↗</i>
        </a>
        <a
          v-for="l in c.links"
          :key="l.url"
          class="desk-btn desk-btn-ghost"
          :href="l.url"
          target="_blank"
          rel="noopener"
        >
          {{ l.label }}
        </a>
      </div>

      <div v-if="c.command" class="desk-command">
        <code>{{ c.command }}</code>
        <button type="button" @click="copyText(c.command)">
          {{ copied === c.command ? '已复制' : '复制' }}
        </button>
      </div>

      <p v-if="c.note" class="desk-note">{{ c.note }}</p>
    </article>
  </div>

  <section v-if="channels.recent && channels.recent.length" class="desk-recent">
    <div class="section-head">
      <h2>最近发的</h2>
      <p>挑几篇放在这里，完整的在各平台。</p>
    </div>
    <ol class="post-list">
      <li v-for="r in channels.recent" :key="r.url" class="post-row">
        <a class="post-row-main" :href="r.url" target="_blank" rel="noopener">
          <span class="post-row-title">{{ r.title }}</span>
          <span class="post-row-sum">{{ r.source }}</span>
        </a>
        <time class="post-row-date">{{ r.date }}</time>
      </li>
    </ol>
  </section>

  <p class="desk-foot">这些后台都要登录。这个页面只记入口，不存账号，也不碰密码。</p>
</template>
