---
title: 讲武堂
description: 游戏
aside: false
---

<script setup>
import items from '../../data/games.json'
</script>

<h1 class="module-title">讲武堂</h1>

<p class="module-lead">游戏</p>

<ModuleList kind="grid" :items="items" hint="游戏的字段：`name`、`date`、`platform`、`image`、`comment`、`tags`。数据在 `data/games.json`。" />
