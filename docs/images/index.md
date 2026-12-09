---
title: 影像
description: 认真拍的和随手记的，都放一处。点开看原图。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">影像</h1>
<p class="page-lead">认真拍的和随手记的，都放一处。点开看原图。</p>

<script setup>
import items from '../../data/images.json'
</script>

<ModuleList kind="gallery" :items="items" base="/images" prefix="/" hint="还没有影像。" />
