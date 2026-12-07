---
title: 观戏台
description: 视频
aside: false
---

<script setup>
import items from '../../data/videos.json'
</script>

<h1 class="module-title">观戏台</h1>

<p class="module-lead">视频</p>

<ModuleList kind="media" :items="items" hint="视频的字段：`title`、`date`、`type`（`bilibili`/`youtube`/`local`）、`id` 或 `src`、`poster`、`summary`。数据在 `data/videos.json`。" />
