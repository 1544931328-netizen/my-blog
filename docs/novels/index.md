---
title: 曲院回廊
description: 小说与连载
aside: false
---

<script setup>
import items from '../../data/novels.json'
</script>

<h1 class="module-title">曲院回廊</h1>

<p class="module-lead">小说与连载</p>

<ModuleList kind="list" :items="items" hint="小说的字段：`title`、`date`、`summary`、`status`（如「连载中」）、`link`。数据在 `data/novels.json`。" />
