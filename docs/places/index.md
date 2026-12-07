---
title: 游踪亭
description: 打卡点
aside: false
---

<script setup>
import items from '../../data/places.json'
</script>

<p class="module-lead">打卡点</p>

<ModuleList kind="grid" :items="items" hint="打卡点的字段：`name`、`date`、`place`、`image`、`note`、`url`（地图链接）。数据在 `data/places.json`。" />
