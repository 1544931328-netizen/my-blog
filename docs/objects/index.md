---
title: 格物斋
description: 器物与产品
aside: false
---

<script setup>
import items from '../../data/objects.json'
</script>

<h1 class="module-title">格物斋</h1>

<p class="module-lead">器物与产品</p>

<ModuleList kind="grid" :items="items" hint="器物的字段：`name`、`date`、`price`、`image`、`url`、`comment`、`tags`。数据在 `data/objects.json`。" />
