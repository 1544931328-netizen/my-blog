---
title: 视频
description: 自己拍、自己剪的短片，也收几段觉得值得反复看的。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">视频</h1>
<p class="page-lead">自己拍、自己剪的短片，也收几段觉得值得反复看的。</p>

<script setup>
import items from '../../data/videos.json'
</script>

<ModuleList kind="media" :items="items" base="/videos" prefix="/" hint="视频的字段：`title`、`date`、`type`（`bilibili`/`youtube`/`local`）、`id` 或 `src`、`poster`、`summary`。数据在 `data/videos.json`。" />
