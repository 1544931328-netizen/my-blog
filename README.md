# 我的博客

个人内容沉淀站。内容存 GitHub，VitePress 构建，GitHub Pages 托管，**任何智能体都能通过 API 直接发文章**。

线上地址：**https://ballonecuan.com**（备用：https://1544931328-netizen.github.io/my-blog/）

## 本地跑起来

```bash
npm install
npm run dev      # 本地预览，改文章即时热更新
npm run build    # 构建静态站点到 docs/.vitepress/dist
npm run preview  # 预览构建产物
```

## 目录结构

```
docs/
├── index.md               # 首页（自动生成，勿手改）
├── about.md               # 关于我（手改这里）
├── posts/                 # 所有文章，一个 .md 一篇
│   └── index.md           # 归档页（自动生成，勿手改）
├── tags/                  # 标签页（自动生成，勿手改）
├── public/                # 图片等静态资源，引用路径 /images/xxx.png
└── .vitepress/
    ├── config.mts         # 站点配置：标题、导航、侧边栏、搜索
    └── theme/custom.css   # 样式
scripts/
├── gen-posts.mjs          # 构建前扫描文章，生成首页/归档/标签
├── posts-lib.mjs          # 文章解析与渲染
└── publish.mjs            # 命令行发布工具（调 GitHub API）
site.config.json           # 站点标题、描述、作者、GitHub 链接
接口说明.md                 # 给智能体看的发布接口文档
```

## 写文章

在 `docs/journal/` 新建 `日期-英文短标题.md`：

```markdown
---
title: 文章标题
date: 2026-12-07
tags: [随笔]
summary: 一句话摘要
---

正文。
```

首页、归档页、标签页、侧边栏都会自动更新，不用手动维护列表。

## 发布

```bash
# 方式一：命令行工具（需要 .env 里的 Token，见 接口说明.md）
npm run publish -- --file 我的文章.md

# 方式二：直接推
git add -A && git commit -m "新增文章" && git push
```

推送后 GitHub Actions 自动构建部署，约 1~2 分钟上线。

给其他智能体用的完整接口说明见 [接口说明.md](./接口说明.md)。

## 部署

`.github/workflows/deploy.yml`：Node 22 → `npm ci` → `npm run build` → 发布到 GitHub Pages。

自定义域名 `ballonecuan.com` 已绑定：仓库 Settings → Pages 里 Custom domain = `ballonecuan.com`，workflow 里 `BLOG_BASE` 为 `/`。DNS 在阿里云云解析：4 条 A 记录（`@`）指向 185.199.108~111.153，`www` CNAME 指向 `1544931328-netizen.github.io`。
