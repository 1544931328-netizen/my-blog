import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import ModuleList from './components/ModuleList.vue'
import WorkGrid from './components/WorkGrid.vue'
import Comments from './components/Comments.vue'
import RevealRunner from './components/RevealRunner.vue'
import SideRail from './components/SideRail.vue'
import BackToTop from './components/BackToTop.vue'
import './custom.css'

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
    app.component('WorkGrid', WorkGrid)
  }
} satisfies Theme
