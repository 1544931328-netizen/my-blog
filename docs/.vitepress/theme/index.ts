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
// 衬线中文字体自托管：不再走 jsdelivr，首屏少一次跨域往返，国内访问也稳
import '@fontsource/noto-serif-sc/400.css'
import '@fontsource/noto-serif-sc/500.css'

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
  }
} satisfies Theme
