---
title: 音乐
description: 最近在循环的几首。点一下就能听。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">音乐</h1>
<p class="page-lead">最近在循环的几首。点一下就能听。</p>

<script setup>
import items from '../../data/music.json'
</script>

<MusicWall :items="items" cover="tile-music" prefix="/" hint="把网易云或 QQ 音乐的分享链接发过来，会出现在这里。" />
