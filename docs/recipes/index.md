---
title: 菜艺
description: 私房菜的方子、火候和翻车记录。想吃了，照着做。
aside: false
outline: false
lastUpdated: false
---

<h1 class="page-title">菜艺</h1>
<p class="page-lead">私房菜的方子、火候和翻车记录。想吃了，照着做。</p>

<script setup>
import items from '../../data/recipes.json'
</script>

<ModuleList kind="gallery" :items="items" base="/recipes" prefix="/" hint="菜艺的字段：`file`（路径）、`title`、`date`、`place`、`note`（一句话做法）、`tags`。图片放 `docs/public/photos/`，数据在 `data/recipes.json`。" />
