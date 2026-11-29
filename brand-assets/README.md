<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="logo/logo-on-dark-transparent.svg">
    <img src="logo/logo-on-light-transparent.svg" height="56" alt="handbrake">
  </picture>
</p>

# Handbrake brand assets

Every design file for Handbrake lives here: the logo, icons, social images, video cards, the brand sheet and the code tokens. Use these files as they are. Don't redraw them.

<p align="center"><img src="guide/brand-sheet.png" alt="Handbrake brand sheet with logo, colours, type and status labels" width="100%"></p>

## The logo

<img src="logo/mark-1024.png" width="120" align="right" alt="Handbrake mark">

The mark is a **pause sign whose second bar is a lever pulled back**.

* The upright bone bar is the pause. The withdrawal is on hold.
* The green bar, tilted 24 degrees, is the handbrake lever. The guardian has pulled it.

Together they say what the product does in one glance: **the money stops, and someone you trust stopped it**.

The name is written **handbrake** in lowercase in the logo and **Handbrake** in sentences. Never write HandBrake. That spelling belongs to an unrelated video app.

<br clear="right">

## Colours

| Name | Hex | Use |
|---|---|---|
| Obsidian | `#0F1013` | Page background |
| Graphite | `#1C1D22` | Cards and panels |
| Line | `#2A2C33` | Borders and dividers |
| Bone | `#F2F0EC` | Main text and the logo bar |
| Muted | `#8B8E96` | Secondary text, executed state |
| Brake green | `#2FD48A` | Protected, cancelled, primary actions, the logo lever |
| Amber | `#E9A23B` | Pending withdrawals and countdowns |
| Danger | `#E5534B` | Errors and the Pull the brake button only |

Brake green is our own shade. It is not Solana's brand green, so Handbrake never looks like an official Solana product.

## Type

| Font | Use |
|---|---|
| Geist SemiBold | Headings and the wordmark |
| Geist Medium | Interface text |
| Geist Mono | Numbers, timers, addresses, labels |

Countdowns always use Geist Mono, so the digits don't jump as they change.

## Rules

1. Green means safe or cancelled. Amber means pending. Red means error or the brake action. Nothing else gets colour.
2. Every status shows a word next to its colour, never colour alone.
3. No gradients, no glow effects, no shields, no floating coins.
4. Keep clear space around the logo equal to the height of the mark's bar.
5. On light backgrounds use `logo-on-light`. On dark backgrounds use `logo-on-dark`.

## What's in each folder

| Folder | Files | Use |
|---|---|---|
| [`logo/`](logo) | Wordmark logos for dark and light backgrounds (SVG and 3x PNG), the square mark in dark, light and bare versions, a 1024 px mark | Website header, README, slides, Canva, CapCut |
| [`icons/`](icons) | `icon.svg`, `icon-512.png`, `apple-icon.png`, `favicon-32.png`, `favicon.ico` | Browser tab, phone home screen, app stores |
| [`social/`](social) | `x-banner.png` (1500 by 500), `x-avatar.png` (400 by 400, safe for circle crops), `og-image.png` (1200 by 630) | X profile, link previews on X, WhatsApp, LinkedIn |
| [`video/`](video) | `video-title.png` and `video-end.png` (1920 by 1080), `handbrake-promo-720p.mp4` | First and last frames of any video, the 55 second promo |
| [`guide/`](guide) | `brand-sheet.png`, `lifecycle.svg`, `readme-hero.png` | One page reference for anyone designing, the withdrawal diagram, the README banner |
| [`code/`](code) | `brand.css`, `Logo.tsx`, `layout-fonts.tsx` | Colour and font tokens and a React logo component |

The files in `code/` were written for a Tailwind 4 and Next.js setup. In this Vite app, treat them as a reference for the exact colour values, font choices and logo geometry.

## The promo video

<p align="center"><img src="video/video-title.png" width="49%" alt="Video title card"> <img src="video/video-end.png" width="49%" alt="Video end card"></p>

`video/handbrake-promo-720p.mp4` is a 55 second promo with a female voiceover and sound design. It's a compressed copy for the repo. The full 1080p version is with the team.

Sound effects come from Freesound under Creative Commons 0, so no attribution is needed. The voiceover was generated with Higgsfield.
