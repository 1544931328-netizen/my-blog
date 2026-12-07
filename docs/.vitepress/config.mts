import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts, groupByYear } from '../../scripts/posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const posts = readPosts(path.join(root, 'docs/posts')).filter((p) => !p.draft)
const years = groupByYear(posts)

// 部署在子路径时（如 GitHub Pages 的 /my-blog/）通过 BLOG_BASE 指定，默认根路径
const base = (process.env.BLOG_BASE || '/').replace(/\/*$/, '/')

const sidebar = [
  {
    text: '浏览',
    items: [
      { text: '全部文章', link: '/posts/' },
      { text: '标签', link: '/tags/' },
      { text: '相册', link: '/photos/' },
      { text: '视频', link: '/videos/' },
      { text: '分享', link: '/shares/' },
      { text: '推荐', link: '/products/' }
    ]
  },
  ...years.map((y, i) => ({
    text: `${y.year} 年`,
    collapsed: i > 1,
    items: y.posts.map((p) => ({ text: p.title, link: p.link }))
  })),
  {
    text: '关于',
    items: [{ text: '关于我', link: '/about' }]
  }
]

const socialLinks = site.github
  ? [{ icon: 'github', link: site.github }]
  : []

export default defineConfig({
  lang: site.lang || 'zh-CN',
  title: site.title,
  description: site.description,
  base,
  cleanUrls: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    ['meta', { name: 'author', content: site.author || '' }],
    ['meta', { name: 'theme-color', content: '#3B2A20' }]
  ],
  markdown: {
    lineNumbers: true,
    image: { lazyLoading: true }
  },
  // 页面会直接 import 仓库根目录 data/*.json，dev server 需要放行上一级目录
  vite: {
    server: { fs: { allow: ['..'] } }
  },
  themeConfig: {
    logo: '/favicon.svg',
    nav: [
      { text: '首页', link: '/' },
      { text: '文章', link: '/posts/' },
      { text: '相册', link: '/photos/' },
      { text: '视频', link: '/videos/' },
      { text: '分享', link: '/shares/' },
      { text: '推荐', link: '/products/' },
      { text: '关于', link: '/about' }
    ],
    sidebar,
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    lastUpdated: {
      text: '最后更新',
      formatOptions: { dateStyle: 'short', timeStyle: 'short' }
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: '搜索文章', buttonAriaLabel: '搜索文章' },
          modal: {
            noResultsText: '没有找到相关内容',
            resetButtonTitle: '清空',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭'
            }
          }
        }
      }
    },
    socialLinks,
    footer: {
      message: `© ${new Date().getFullYear()} ${site.author || site.title}${site.email ? ' · ' + site.email : ''}`,
      copyright: `${site.title} · 由 VitePress 构建 · 内容存于 GitHub`
    }
  }
})
