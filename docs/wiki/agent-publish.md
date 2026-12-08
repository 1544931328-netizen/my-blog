---
title: "静态站怎么让智能体直接发文"
description: "不用自建后端：把文章当文件，用 GitHub Contents API 直接 PUT，提交即触发构建。任意语言、任意智能体都能写。"
aside: false
outline: false
lastUpdated: false
prev: false
next: false
---

<div class="detail">

<p class="detail-eyebrow"><a href="/wiki/">知识库</a><span>·</span>2026-12-07</p>

<h1 class="detail-title">静态站怎么让智能体直接发文</h1>

<p class="detail-lead">不用自建后端：把文章当文件，用 GitHub Contents API 直接 PUT，提交即触发构建。任意语言、任意智能体都能写。</p>



<div class="detail-body">
<p>静态站通常被认为没法写后台。其实不需要后台——仓库本身就是存储，提交就是写操作。</p>
<p>做法只有一步：拿一个有写权限的 Token，往 contents 接口 PUT 一段 Base64 的 Markdown。路径就是文件名，文件就是文章。</p>
<p>PUT 成功后 GitHub 产生一次普通提交，Actions 检测到 push 自动重新构建，一两分钟后线上就是新的。</p>
<p>要点有三个：内容是整篇文件（含 frontmatter）的 Base64；中文按 UTF-8 编码后转，否则线上乱码；同路径重复写要先取 sha。</p>
<p>代价是每次发文都会多一次完整构建。文章多了以后，可以考虑把构建拆成只重算列表页。</p>
</div>





<p class="detail-tags"><span>建站</span><span>接口</span></p>



<p class="detail-link"><a class="btn btn-solid" href="/journal/2026-12-07-how-this-blog-works">读全文 <i aria-hidden="true">›</i></a></p>

<nav class="detail-nav">
  <a class="btn btn-ghost" href="/wiki/"><i aria-hidden="true">‹</i> 全部知识库</a>
  <div class="detail-pager"><span class="icon-btn is-disabled" aria-hidden="true">‹ 上一条</span><a class="icon-btn" href="/wiki/image-size" aria-label="下一条">下一条 ›</a></div>
</nav>

</div>
