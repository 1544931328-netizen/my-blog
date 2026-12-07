import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import ModuleList from './components/ModuleList.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('ModuleList', ModuleList)
  }
} satisfies Theme
