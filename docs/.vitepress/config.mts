import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPosts, groupByYear } from '../../scripts/posts-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf-8'))
const posts = readPosts(path.join(root, 'docs/journal')).filter((p) => !p.draft)
const years = groupByYear(posts)

// 由 scripts/gen-status.mjs 生成：更新日期、各板块数量、在写/在读
const statusPath = path.join(root, 'docs', '.vitepress', 'status.json')
let status: Record<string, any> | null = null
try {
  status = JSON.parse(fs.readFileSync(statusPath, 'utf-8'))
} catch {
  status = null
}

// 部署在子路径时（如 GitHub Pages 的 /my-blog/）通过 BLOG_BASE 指定，默认根路径
const base = (process.env.BLOG_BASE || '/').replace(/\/*$/, '/')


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
    ['meta', { name: 'theme-color', content: '#faf9f6' }],
    ['link', { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-serif-sc@5.1.1/400.css'
      }
    ],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://cdn.jsdelivr.net/npm/@fontsource/noto-serif-sc@5.1.1/500.css'
      }
    ],
    [
      'script',
      { type: 'application/ld+json' },
      JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: '裘维瀚',
        alternateName: ['川屹C/Y', '川屹'],
        url: 'https://ballonecuan.com/about',
        jobTitle: '作家、医药科技公司质量安全负责人',
        description:
          '裘维瀚，杭州人，上海中医药大学中药学学士。起点中文网连载《九州填坑实操指南》《缄月》《阴符：被捡来捡去的无用之人》《黑书诡案：死者的倒影》四部长篇；杭州达维先医药科技有限公司质量安全负责人兼管理者代表；2013 年在《中成药》发表《葛根煨制前后成分的比较研究》，署名四件发明专利。',
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: '上海中医药大学'
        },
        sameAs: [
          'https://www.qidian.com/book/1051714148/',
          'https://www.qidian.com/book/1051878034/',
          'https://www.qidian.com/book/1051878331/',
          'https://www.qidian.com/book/1051938914/'
        ]
      })
    ]
  ],
  sitemap: {
    hostname: (site.url || 'https://ballonecuan.com').replace(/\/+$/, '')
  },
  transformHead({ pageData }: any) {
    const head: any[] = []
    if (pageData?.relativePath === 'index.md') {
      head.push([
        'link',
        {
          rel: 'preload',
          as: 'image',
          href: `${base}photos/opt/splash-1440.webp`,
          imagesrcset: `${base}photos/opt/splash-960.webp 960w, ${base}photos/opt/splash-1440.webp 1440w`,
          imagesizes: '100vw',
          fetchpriority: 'high'
        }
      ])
    }
    if (pageData?.relativePath === 'home.md') {
      head.push([
        'link',
        {
          rel: 'preload',
          as: 'image',
          href: `${base}photos/opt/hero-1440.webp`,
          imagesrcset: `${base}photos/opt/hero-960.webp 960w, ${base}photos/opt/hero-1440.webp 1440w`,
          imagesizes: '(max-width: 900px) 100vw, 52vw',
          fetchpriority: 'high'
        }
      ])
    }
    return head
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
    logoLink: '/home',
    status,
    nav: [
      { text: '日志', link: '/journal/' },
      {
        text: '影像',
        items: [
          { text: '图片', link: '/images/' },
          { text: '视频', link: '/videos/' }
        ]
      },
      { text: '品推', link: '/picks/' },
      { text: '作品', link: '/works' },
      {
        text: '更多',
        items: [
          { text: '美学笔记', link: '/aesthetics/' },
          { text: '菜艺', link: '/recipes/' },
          { text: '知识库', link: '/wiki/' },
          { text: '头条', link: '/desk' },
          { text: '现在', link: '/now' },
          { text: '归档', link: '/archive/' },
          { text: '联系', link: '/contact' }
        ]
      },
      { text: '关于', link: '/about' }
    ],
    sidebar: false,
    outline: false,
    docFooter: { prev: false, next: false },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '目录',
    darkModeSwitchLabel: '主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',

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
      copyright: `${site.title} · 微信 ${site.phone || ''}`
    }
  }
})
