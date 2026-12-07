---
title: 听松小榭
description: 歌单与声音
aside: false
---

<script setup>
import items from '../../data/music.json'
</script>

<h1 class="module-title">听松小榭</h1>

<p class="module-lead">歌单与声音</p>

<ModuleList kind="media" :items="items" hint="音乐的字段：`title`、`artist`、`date`、`type`（`netease` 填歌曲 ID，`local` 填 `src`）、`note`。数据在 `data/music.json`。" />
