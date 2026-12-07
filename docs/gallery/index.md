---
title: 拾光池
description: 日常影像
aside: false
---

<script setup>
import items from '../../data/gallery.json'
</script>

<h1 class="module-title">拾光池</h1>

<p class="module-lead">日常影像</p>

<ModuleList kind="gallery" :items="items" hint="日常影像的字段：`file`、`title`、`date`、`note`。图片放 `docs/public/photos/`，数据在 `data/gallery.json`。" />
