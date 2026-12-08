---
title: 图片
description: 认真拍的和随手记的，都放一处。点开看原图。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">图片</h1>
<p class="page-lead">认真拍的和随手记的，都放一处。点开看原图。</p>

<script setup>
import items from '../../data/images.json'
</script>

<ModuleList kind="gallery" :items="items" base="/images" prefix="/" hint="图片的字段：`file`（路径）、`title`、`date`、`place`、`note`。图片放 `docs/public/photos/`，数据在 `data/images.json`。" />
