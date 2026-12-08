---
title: "GitHub Pages 绑自有域名的完整步骤"
description: "DNS 加四条 A 记录指向 GitHub 的 IP，CNAME 给 www，再在仓库设置里填域名。证书自动签发，强制 HTTPS 一键。"
aside: false
outline: false
lastUpdated: false
prev: false
next: false
---

<div class="detail">

<p class="detail-eyebrow"><a href="/wiki/">知识库</a><span>·</span>2026-12-03</p>

<h1 class="detail-title">GitHub Pages 绑自有域名的完整步骤</h1>

<p class="detail-lead">DNS 加四条 A 记录指向 GitHub 的 IP，CNAME 给 www，再在仓库设置里填域名。证书自动签发，强制 HTTPS 一键。</p>



<div class="detail-body">
<p>第一条：域名先解析到 GitHub 的四个 IP（185.199.108.153 到 111.153），记录类型 A，主机名 @。</p>
<p>第二条：给 www 加一条 CNAME，指向 &lt;用户名&gt;.github.io。两条都加，访问哪种写法都不会掉。</p>
<p>然后去仓库 Settings → Pages，把 Custom domain 填成你的域名。GitHub 会去验证 DNS，通过后自动签证书。</p>
<p>证书签发要等几分钟到几小时。签发完打开 Enforce HTTPS，之后 http 会自动跳到 https。</p>
<p>踩坑提醒：域名解析生效前别急着点验证，会失败并且要等冷却。改完 DNS 用 dig 确认再操作。</p>
</div>





<p class="detail-tags"><span>建站</span><span>域名</span></p>





<nav class="detail-nav">
  <a class="btn btn-ghost" href="/wiki/"><i aria-hidden="true">‹</i> 全部知识库</a>
  <div class="detail-pager"><a class="icon-btn" href="/wiki/image-size" aria-label="上一条">‹ 上一条</a><a class="icon-btn" href="/wiki/markdown-rules" aria-label="下一条">下一条 ›</a></div>
</nav>

</div>
