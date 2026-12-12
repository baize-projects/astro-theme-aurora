---
title: About Aurora 3
date: 2026-09-19
description: Aurora 3 provides static HTML, multilingual content, focused islands, and a build-time Markdown pipeline.
comments: false
---

Aurora 3 provides static HTML, multilingual content, focused islands, and a build-time Markdown pipeline.

## A static-first migration

Aurora 3 moves routing, content collections, SEO, archives, taxonomy, RSS, sitemap, and Pagefind indexing into Astro build time. The generated article is ordinary HTML: it remains useful with JavaScript disabled and deploys cleanly to static hosting.

## Rich Markdown, carefully bounded

The single Astro → Remark → Rehype → Shiki pipeline supports CommonMark, GFM tables and tasks, Aurora containers, syntax highlighting, raw HTML media, and build-time KaTeX math. Vue islands are reserved for search, comments, lightbox, code copy, theme, mobile navigation, and Dia.
