---
title: 美学笔记
description: 留白、比例、光线、材质。看见好的，记一笔。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">美学笔记</h1>
<p class="page-lead">留白、比例、光线、材质。看见好的，记一笔。</p>

<script setup>
import items from '../../data/aesthetics.json'
</script>

<ModuleList kind="list" :items="items" base="/aesthetics" prefix="/" hint="美学笔记的字段：`title`、`date`、`summary`、`tags`。数据在 `data/aesthetics.json`。" />
