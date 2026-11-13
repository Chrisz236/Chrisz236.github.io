---
title: "PocketPi & PocketPlay"
tagline: "A pocket-sized Linux handheld, a custom touch player built for its 2.8-inch screen, and the single frame that sparked PocketEarth."
summary: "PocketPi pairs a Raspberry Pi Zero 2 W with a 2.8-inch touchscreen and a battery hat, skipping the desktop environment entirely to run a touch terminal with an on-screen keyboard straight on the framebuffer. PocketPlay is the media player I built on top of it around mpv, using DRM/KMS output, H.264 hardware decoding, and a custom touch controller for local files and HLS streams. Getting both to work meant debugging display geometry, corrupted font glyphs, and raw input coordinates. Watching NASA footage on the finished player is what ultimately led this hardware toward PocketEarth."
kind: hardware
order: 4
year: "2026"
tags: [Raspberry Pi, Embedded Linux, C, Python, Ctx, Linux Framebuffer, DRM/KMS, mpv, FFmpeg, Touch Input]
facts:
  - { label: Date, value: "October 2026" }
  - { label: Hardware, value: "Raspberry Pi Zero 2 W, 2.8-inch 480×640 touchscreen, UPS-Lite battery hat" }
  - { label: System, value: "Debian 13, no desktop environment; Ctx terminal rendered straight to the Linux framebuffer" }
  - { label: Player, value: "mpv with DRM/KMS + OpenGL output; V4L2 M2M hardware H.264 decoding; custom Python touch controller via JSON IPC" }
  - { label: Category, value: "Embedded Linux / Hardware Prototype" }
  - { label: Follow-up, value: "PocketEarth" }
cover: /media/pocketpi/pocketpi-hero.jpg
coverAlt: "PocketPi sitting on a desk running fastfetch in the terminal"
---

## PocketPi: A Terminal That Fits in Your Palm

I wanted a genuinely usable pocket Linux computer without the overhead of a desktop GUI. PocketPi runs [Ctx](https://ctx.graphics), a lightweight graphics and terminal framework, straight on the Linux framebuffer. I did not write Ctx itself; my job was porting, configuring, and patching it until it behaved properly on this specific panel.

<figure class="photo"><div class="cols-2"><img src="/media/pocketpi/pocketpi-typing.jpg" alt="Typing commands on the on-screen keyboard" /><img src="/media/pocketpi/pocketpi-htop.jpg" alt="htop running on PocketPi" /></div><figcaption>Left: Typing on the modified on-screen keyboard. Right: htop running on the hardware.</figcaption></figure>

Most of the engineering effort went into this layer, and almost none of it was application code:

- **Corrupted framebuffer output.** Early builds drew corrupted tiles across the screen. I had to work through framebuffer geometry, pixel formats, and refresh behavior one at a time, pushing solid color fills just to isolate whether the panel driver or the renderer was at fault.
- **Broken font glyphs.** For a while, terminal text rendered as garbage characters. Switching fonts did not help because the actual bug was inside Ctx's font data and glyph drawing commands, where coordinate values were getting corrupted.
- **Rotation and touch mapping.** The physical panel is portrait, but the device is held in landscape. Rotating the display meant remapping the raw touch coordinates so that taps registered at the right position.
- **On-screen keyboard.** Typing on a 2.8-inch screen is difficult. I reworked Ctx's built-in keyboard layout and input handling until it was practical to type on.

By October 28, display orientation, touch input, keyboard layout, and rendering were all working well enough to run standard CLI tools like `htop` and `fastfetch` reliably.

<figure class="photo"><img src="/media/pocketpi/pocketpi-ups.jpg" alt="Back view of PocketPi showing the UPS-Lite battery board" /><figcaption>Back of the hardware stack: the UPS-Lite board and battery tucked beneath the Pi Zero 2 W.</figcaption></figure>

## PocketPlay: Reusing the Engine, Building the Experience

Once the terminal was stable, I wanted to see what else the hardware could do, starting with video. I built PocketPlay around **mpv** rather than writing a media player or decoding pipeline from scratch. mpv brings a mature playback engine and FFmpeg format support for both local files and network streams. That let me focus on the problems unique to this handheld: getting frames onto the panel without a window manager, and making playback controllable by touch.

- **Direct video output.** With no desktop environment in the way, mpv renders straight to the panel via DRM/KMS and OpenGL.
- **Hardware decoding.** H.264 video routes through FFmpeg's V4L2 M2M decoder to use the Raspberry Pi's VideoCore hardware, falling back to software decoding only when a file format demands it.
- **Custom touch controller.** I wrote a standalone Python program that reads raw Goodix touchscreen events over `evdev`, drives mpv via JSON IPC, and draws the playback UI directly over the video as an ASS subtitle overlay.
- **Terminal handoff.** Launching a video cleanly takes over the display from the framebuffer-backed Ctx terminal and returns it when playback exits.

PocketPlay handles both local media and HLS (M3U8) streams. Tapping the screen brings up the OSD: play/pause, 10-second jumps forward and back, a scrubbable timeline that works even across four-hour streams, plus sliders for volume and backlight brightness. A Fit / Fill toggle switches between letterboxed full frames and cropped full-screen playback; 4:3 footage in Fill mode covers the entire panel edge to edge with no black bars.

<figure class="photo"><div class="cols-2"><img src="/media/pocketpi/pocketplay-fit.jpg" alt="PocketPlay touch overlay in Fit mode" /><img src="/media/pocketpi/pocketplay-fill.jpg" alt="PocketPlay touch overlay in Fill mode" /></div><figcaption>The touch overlay pulled up over an HLS stream. Left: Fit mode. Right: Fill mode a bit later in the same stream.</figcaption></figure>

## What the Screen Turned Out to Be Good At

While testing PocketPlay, I played a NASA Artemis promotional film. One shot showed Earth against black space, and on this dense little 2.8-inch panel, it looked far more striking than I expected. It felt less like a video and more like a small window.

<figure class="photo"><img src="/media/pocketpi/pocketplay-artemis-earth.jpg" alt="PocketPlay playing a shot of Earth from NASA Artemis footage" /><figcaption>The frame that started the next project. PocketPlay running a local file; footage courtesy of NASA.</figcaption></figure>

Up to that point, the guiding question had been "how do I make a tiny Linux computer usable?" After seeing that frame, the question shifted to "what kind of experience actually belongs on a screen this small?" The answer wasn't another command-line utility. It was [PocketEarth](/en/projects/pocketearth/): a standalone project with its own custom renderer built to draw Earth as it looks right now, which eventually grew into a native macOS app as well.

<figure class="photo"><img src="/media/pocketpi/pocketearth-on-pi.jpg" alt="PocketEarth running on PocketPi" /><figcaption>The same hardware today: PocketEarth launched straight from the PocketPi terminal.</figcaption></figure>