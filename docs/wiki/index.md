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

<ModuleList kind="list" :items="items" base="/wiki" prefix="/" hint="知识库的字段：`title`、`date`、`summary`、`tags`、`link`（可指向站内文章）。数据在 `data/wiki.json`。" />
