---
title: 品推
description: 用得久了才敢推荐。写优点，也写它不适合谁。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">品推</h1>
<p class="page-lead">用得久了才敢推荐。写优点，也写它不适合谁。</p>

<script setup>
import items from '../../data/picks.json'
</script>

<ModuleList kind="grid" :items="items" base="/picks" prefix="/" hint="品推的字段：`name`、`date`、`image`、`url`、`price`、`comment`、`tags`。数据在 `data/picks.json`。" />
