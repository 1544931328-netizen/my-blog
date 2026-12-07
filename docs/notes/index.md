---
title: 养心阁
description: 心得与随手记
aside: false
---

<script setup>
import items from '../../data/notes.json'
</script>

<h1 class="module-title">养心阁</h1>

<p class="module-lead">心得与随手记</p>

<ModuleList kind="list" :items="items" hint="心得的字段：`date`、`text` 或 `title` + `summary`、`tags`。数据在 `data/notes.json`。" />
