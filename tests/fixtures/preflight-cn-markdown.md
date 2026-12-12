---
title: CN Markdown Same-Origin Probe
---

Ordinary external domain image (must have `src` stripped in CN mode):

![External probe](https://example.org/ordinary-third-party.png)

Raw HTML third-party `src`, `srcset`, and `poster` (must be stripped in CN mode):

<img data-probe="raw-ext-img" src="https://images.example.net/banner.png" srcset="https://images.example.net/banner-1x.png 1x, https://images.example.net/banner-2x.png 2x" alt="raw external" />

<img data-probe="mixed-srcset-img" src="/favicon.svg" srcset="https://images.example.net/drop.png 1x, /favicon.svg 2x" alt="mixed srcset" />

<video data-probe="ext-video" poster="https://video.example.org/poster.jpg"></video>

<svg width="24" height="24" data-probe="ext-svg">
  <image href="https://assets.example.org/vector.png" />
</svg>

Local image and passive external navigation link (must remain intact):

![Local favicon](/favicon.svg)

[External Reference Link](https://example.org/documentation)

:::youtube dQw4w9WgXcQ CN Embed Probe :::
