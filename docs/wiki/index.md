---
title: 知识库
description: 踩过的坑、查过的资料、能复用的做法。按主题归档。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">知识库</h1>
<p class="page-lead">踩过的坑、查过的资料、能复用的做法。按主题归档。</p>

<script setup>
import items from '../../data/wiki.json'
</script>

<ModuleList kind="list" :items="items" base="/wiki" prefix="/" hint="还没有条目。踩过的坑会整理进来。" />
