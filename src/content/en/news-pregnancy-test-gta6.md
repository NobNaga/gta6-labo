---
title: "GTA 6 on a Pregnancy Test Is a Display Mod, Not a Port"
description: "A modified Clearblue pregnancy test showing GTA 6 footage passed 1.2 million views on X. The game runs on an Xbox Series X; the test is only a tiny streaming display."
pubDate: 2026-12-23T08:55:00+09:00
image: /assets/thumb-news-snow-christmas-2026.webp
category: news
related: [news-grandma-gta-ai, news-update-1004-rumor]
sources: []
draft: false
---

A video of GTA 6 footage playing on the tiny screen of a pregnancy test is spreading on X. The conclusion up front: GTA 6 is not running on the pregnancy test. The test is a display, and the game itself runs on an Xbox Series X.

## The mod is about displaying, not running

- The creator is MORPH, who posted the full video on YouTube on December 10
- An X post sharing the clip on December 22 passed 1.2 million views
- The hardware inside the shell is not the test's own

MORPH fitted a 160 x 80 colour panel and an ESP32-S3 microcontroller inside the casing of a retail Clearblue digital pregnancy test. Neither the screen nor the board is original test hardware; both were built in afterwards.

The signal path is explicit. The Xbox Series X feeds a capture device into a PC, custom software called MicroStream compresses the frames, and Wi-Fi sends them to the test, which only displays what it receives.

## Performance stops at "watchable"

- The first attempts ran at roughly 0.5 FPS, like a slideshow
- After tuning, the stream peaked at over 12 FPS
- On-screen text is unreadable and real play is impractical

Two days of coding and adjustment improved the output, but fine detail is crushed and text cannot be read. MORPH's own attempt to escape a five-star chase using only the tiny screen ended in chaos, and his verdict was to stick with a television.

## The latest entry in the "run it on anything" tradition

- The build follows the long-running "Can it run DOOM?" tradition
- This version streams to the device instead of running on it
- Multiple outlets describe the same streaming setup

Putting game footage on calculators, printers and other unlikely hardware is an old hobbyist genre. This build belongs to it, with one distinction: the feat is not running GTA 6 on a test, but building a streaming endpoint small enough to fit inside one.

Read as a headline, the story sounds like a port. Taken apart, it is a miniature display experiment. With that line drawn, the clip is exactly what it should be: an entertaining piece of engineering.
