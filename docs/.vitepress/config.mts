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

const modules = JSON.parse(fs.readFileSync(path.join(root, 'data/modules.json'), 'utf-8'))
const groups = [...new Set(modules.map((m) => m.group))]
const moduleSection = (g) => modules.filter((m) => m.group === g).map((m) => ({ text: m.name, link: m.route }))

const sidebar = [
  ...groups.map((g) => ({ text: g, items: moduleSection(g) })),
  {
    text: '编年',
    items: [
      { text: '全部文章', link: '/posts/' },
      { text: '标签', link: '/tags/' }
    ]
  },
  {
    text: '关于',
    items: [
      { text: '其人', link: '/about' },
      { text: '订阅', link: '/subscribe' }
    ]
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
  // 宣纸质感是这套设计的底子，默认固定浅色（需要深色时把下面一行去掉即可恢复切换）
  appearance: false,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` }],
    [
      'link',
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: site.title || '订阅',
        href: `${base}feed.xml`
      }
    ],
    ['meta', { name: 'author', content: site.author || '' }],
    ['meta', { name: 'theme-color', content: '#FAF7F1' }]
  ],
  sitemap: {
    hostname: (site.url || 'https://ballonecuan.com').replace(/\/+$/, '')
  },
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
      { text: '园图', link: '/#yuan' },
      { text: '观澜亭', link: '/posts/' },
      { text: '订阅', link: '/subscribe' },
      { text: '其人', link: '/about' }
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
      text: '订于',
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
      message: `© ${new Date().getFullYear()} ${site.author || site.title}`,
      copyright: `${site.title} · 微信同号 ${site.phone || ''}`
    }
  }
})
