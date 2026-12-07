---
title: 留影轩
description: 摄影作品
aside: false
---

<script setup>
import items from '../../data/photography.json'
</script>

<h1 class="module-title">留影轩</h1>

<p class="module-lead">摄影作品</p>

<ModuleList kind="gallery" :items="items" hint="摄影的字段：`file`（图片路径）、`title`、`date`、`place`、`note`。图片放 `docs/public/photos/`，数据在 `data/photography.json`。" />
