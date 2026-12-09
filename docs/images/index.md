---
title: 影像
description: 按日子排。点开看大图。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">影像</h1>
<p class="page-lead">按日子排。点开看大图。</p>

<script setup>
import items from '../../data/images.json'
import days from '../../data/images-days.json'
</script>

<PhotoTimeline :items="items" :days="days" cover="autumn-pond" prefix="/" hint="还没有影像。拍到了再放进来。" />
