import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import ModuleList from './components/ModuleList.vue'
import WorkGrid from './components/WorkGrid.vue'
import ChannelGrid from './components/ChannelGrid.vue'
import AskDeepSeek from './components/AskDeepSeek.vue'
import Comments from './components/Comments.vue'
import RevealRunner from './components/RevealRunner.vue'
import StatusRail from './components/StatusRail.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'doc-after': () => h(Comments),
      'layout-bottom': () => [h(StatusRail), h(RevealRunner)]
    })
  },
  enhanceApp({ app }) {
    app.component('ModuleList', ModuleList)
    app.component('WorkGrid', WorkGrid)
    app.component('ChannelGrid', ChannelGrid)
    app.component('AskDeepSeek', AskDeepSeek)
  }
} satisfies Theme
