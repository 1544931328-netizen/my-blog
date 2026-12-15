import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import ModuleList from './components/ModuleList.vue'
import PhotoTimeline from './components/PhotoTimeline.vue'
import MusicWall from './components/MusicWall.vue'
import WorkGrid from './components/WorkGrid.vue'
import Comments from './components/Comments.vue'
import RevealRunner from './components/RevealRunner.vue'
import SideRail from './components/SideRail.vue'
import BackToTop from './components/BackToTop.vue'
import './custom.css'
import './layers.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(Comments),
      'layout-bottom': () => [h(SideRail), h(BackToTop), h(RevealRunner)]
    })
  },
  enhanceApp({ app }) {
    app.component('ModuleList', ModuleList)
    app.component('PhotoTimeline', PhotoTimeline)
    app.component('MusicWall', MusicWall)
    app.component('WorkGrid', WorkGrid)
    if (typeof window !== 'undefined') {
      // 外链视频（B 站 / YouTube）点击后才挂 iframe，首屏不加载第三方播放器
      window.addEventListener('click', (e) => {
        const target = e.target as HTMLElement | null
        const btn = target?.closest?.('.video-facade')
        if (!btn) return
        const box = btn.closest('.is-facade') as HTMLElement | null
        const src = box?.dataset?.embed
        if (!box || !src) return
        const iframe = document.createElement('iframe')
        iframe.src = src
        iframe.title = '视频'
        iframe.setAttribute('frameborder', '0')
        iframe.setAttribute('allowfullscreen', '')
        iframe.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture')
        box.replaceChildren(iframe)
      })
      // Service Worker：缓存已访问页面与资源，站内跳转 / 再次打开走本地缓存
      if ('serviceWorker' in navigator && import.meta.env.PROD) {
        navigator.serviceWorker
          .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
          .then(() => navigator.serviceWorker.ready)
          .then((reg) => {
            if (!reg?.active) return
            const canWarm = () => {
              const c = (navigator as any).connection
              if (!c) return true
              if (c.saveData) return false
              if (c.effectiveType === 'slow-2g' || c.effectiveType === '2g') return false
              const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
              if (nav && (nav.responseStart > 2500 || nav.duration > 5000)) return false
              return true
            }
            const go = () => {
              setTimeout(() => {
                if (canWarm()) reg.active?.postMessage({ type: 'warm' })
              }, 1200)
            }
            if (document.readyState === 'complete') go()
            else window.addEventListener('load', go, { once: true })
          })
          .catch(() => {})
      }
    }
  }
} satisfies Theme
