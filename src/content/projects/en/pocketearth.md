---
title: PocketEarth
tagline: From a chance moment on a 2.8-inch screen to an Earth driven by real data.
summary: An AI-native product journey from Raspberry Pi to Apple silicon. PocketEarth renders the Earth as it is right now — the real day–night line, recent satellite clouds, the aurora, city lights and the space station overhead — first on a Raspberry Pi Zero 2 W, then as a native macOS app.
kind: product
order: 1
featured: true
year: "2026"
tags: [macOS, Metal, Raspberry Pi, Real-time graphics, Claude Code]
stats:
  - { value: "318", label: commits in 13 days }
  - { value: "186", label: public beta testers }
  - { value: "60 fps", label: "on a Raspberry Pi Zero 2 W and on three Mac displays" }
  - { value: "1.0", label: "live on the Mac App Store since December 1" }
facts:
  - { label: Timeline, value: "October 2026 – present. First commit on October 31; 318 commits in 13 days, from an empty repository to App Store submission." }
  - { label: Platforms, value: "Raspberry Pi Zero 2 W, macOS (Apple silicon)" }
  - { label: Type, value: "Independent product / real-time graphics / creative technology / AI-assisted software development" }
  - { label: My role, value: "Product concept, creative direction, interaction design, AI development workflow, visual acceptance, iteration, launch and marketing" }
  - { label: Stack, value: "C, OpenGL ES 2.0, Objective-C, Metal, Python, Claude Code, Cloudflare R2 / Workers, GitHub Actions" }
links:
  - { label: Mac App Store, url: "https://apps.apple.com/app/apple-store/id6830884641?pt=129743592&mt=12&ct=website-en" }
  - { label: pocketearth.app, url: "https://pocketearth.app" }
cover: /media/pocketearth/01-hero.jpg
coverAlt: PocketEarth on a MacBook Pro
video: /media/pocketearth/launch-en.mp4
poster: /media/pocketearth/launch-poster.jpg
videoCaption: 1.0 launch film — now on the Mac App Store.
---

## 01. The Spark: an idea that started by accident

PocketEarth was never planned as a product. It grew out of another hobby project of mine, PocketPI: a Raspberry Pi Zero 2 W paired with a high-density 2.8-inch touch screen, meant to be a tiny Linux terminal for my desk. For it I had written a touch terminal interface on top of ctx, and PocketPlay, a video player built on mpv and DRM/KMS.

While testing PocketPlay's decoding performance I happened to play a NASA Artemis promotional film. A few shots stayed with me: a single Earth, alone against pure black. The screen is only 2.8 inches, but at that pixel density the lighting, the clouds and the thin edge of the atmosphere looked remarkably fine. For a moment it did not look like a video. It looked like a planet floating in a small window on my desk.

I kept following that image. What if this screen stopped looping a recording and rendered an Earth that stays in sync with the real one? I wanted to see where the day–night line is right now, clouds that change as the weather does, the aurora, city lights, and the space station passing overhead. That thought became PocketEarth. It is not about productivity and it does not try to show as much information as possible. It is a quiet window onto the Earth that can sit on a desk for a long time.

![PocketPI hardware](/media/pocketearth/00-pocketpi-hardware.jpg)

*PocketPI: a Raspberry Pi Zero 2 W, a 2.8-inch touch screen and a battery board stacked together. The whole device fits between two fingers.*

---

## 02. Defining the Product: an instrument, not a dashboard

Before any code, I set three visual and product principles for PocketEarth and wrote them down, with reference images, as global design constraints for Claude Code:

* **The realism of NASA photography**: believable light, cloud depth, city lights and atmospheric scattering. It must never look like a cheap plastic ball.
* **The precision of an astronomical instrument**: fine graduations, real UTC time, orbital values and the Sun's position around the globe, so that it reads as an observation of a physical system.
* **The restraint of a mechanical watch**: the interface steps back. No sci-fi HUD, no decorative numbers.

To keep instrument readings from competing with nature, the picture is split into two layers with separate jobs. The **Physical Layer** holds the Earth, atmosphere, clouds, aurora, lightning, meteors and city lights, and keeps the full natural spectrum. The **Instrument Layer** holds graduations, orbit markers and geographic information, and uses only four symbol colours in titanium grey and amber, plus one warning colour that appears only during a strong geomagnetic storm (Kp ≥ 6).

On top of that sits one rule for the whole project: **real data decides what happens; design decides how it is shown.** The day–night line is tied to real UTC, while the camera may move faster for the sake of the view. The extent of the aurora comes directly from NOAA's forecast, while the transparency, motion and layering of its curtains are an artistic treatment. The viewpoint may change, but artistic choices are never presented as physical motion, and a simulation is never presented as an observation. Wherever something is exaggerated (the ×2 cloud-top height below, for example), the documentation says so.

![Concept reference and the real Raspberry Pi output](/media/pocketearth/02-reference-vs-pi.jpg)

*Left: the AI-generated concept image made before development, the visual reference for all of v0.1. Right: real output from the Raspberry Pi's GPU one day later (640×480). The reference set the composition and the mood; the final colours ended up far more restrained than the reference.*

---

## 03. Building an AI-native Development Workflow

Almost all of PocketEarth's code was written with Claude Code. I did not want to use it as a text-to-code question box, though. I wanted a complete engineering loop: understand the goal, change the code, build and run it, capture the real picture, compare it with the target, and iterate.

So I set up an automated environment over SSH between my development machine and the Raspberry Pi. Claude Code enters an isolated directory on the Pi through a preconfigured SSH alias, syncs the code with rsync, builds natively on the ARM64 hardware and starts the GPU renderer. To let the AI see what it had produced, the renderer has a built-in GPU readback: it saves the final composed frame (Earth, bezel and HUD included) as a PNG and sends it back together with frame times, memory and temperature. The capture itself had to be verified first. The very first image was an asymmetric test pattern, used to confirm that channel order, vertical flip and screen rotation matched the physical LCD.

![Orientation and channel test pattern for the GPU capture](/media/pocketearth/03-gpu-capture-testpattern.png)

*The first GPU capture of M0: an asymmetric test pattern. A file that can be read is not the same as a screenshot that is correct.*

### A human-led visual acceptance loop

In this loop I spend my time on defining goals and judging the picture, and no longer on most of the low-level shader code. A typical iteration looks like this:

1. **Set the expectation**: a specific visual or interaction goal, with real photography or an AI concept preview as reference.
2. **Build and run**: Claude Code changes the code and runs the real program on the target hardware.
3. **Inspect on the device**: I look at the returned captures and, when needed, at the physical screen. For highlights and smoothness a PNG is only a proxy; the real display is the judge.
4. **Correct the difference**: I compare expectation and result, point out colour casts, wrong proportions or dropped frames, and hand it back for the next round. When a parameter needs choosing, I ask for A/B/C comparison images before deciding.

![Problems I marked on a photo of the device and on a screenshot](/media/pocketearth/04-feedback-annotated.jpg)

*Two real pieces of feedback. Left: my photo of the Raspberry Pi's LCD, with the banding that appeared in the aurora near the edge of the globe circled. Right: a note on a Mac screenshot, saying that seen from the side the aurora should have upright structure (see 07-A). The more specific the feedback, the more accurate the next iteration.*

### Letting the AI act on its own without losing control

The Pi also runs the PocketPI terminal and the PocketPlay player. If a new program takes over the display and crashes, the existing interface stays frozen. So I wrote an `AGENTS.md` at the root of the repository as an operating contract with Claude Code, with strict safety boundaries:

* **Isolated directories and environment**: Claude Code reads and writes only inside a dedicated development directory and must not touch ctx, PocketPlay or any system service. Routine rendering tests run offscreen on the GPU.
* **A safe handover of the display**: only when something has to be reviewed on screen does a launcher, reviewed and separately approved by me, take over the LCD. It restores the original terminal after exit, crash, timeout or a dropped SSH connection. Until that recovery path had passed tests I watched myself, no unattended display takeover was allowed.
* **Evidence, not claims**: compiling is not success. Every milestone reports what was tested on which device, and separates "confirmed on the device" from "confirmed in a capture only".

The project ran across dozens of conversations, and documents carried the context: each stage ended with an updated status document and a handoff note that the next conversation started from. This arrangement let the AI do a large amount of tedious engineering trial and error on its own, while product direction, device safety and final acceptance stayed with me.

---

## 04. The First Product: a real Earth on low-power hardware

The first PocketEarth runs on a Raspberry Pi Zero 2 W. The device has 512 MB of memory and a VideoCore IV GPU, and drives a portrait panel of 480×640 physical pixels (RGB565), rotated in GL to a 640×480 landscape picture. Compared with a desktop GPU this hardware is very sensitive to texture bandwidth, shader complexity and memory. The first job was to get an Earth that is fine enough running stably on the real hardware.

### From a minimal renderer to the full experience

| Stage | What was built, and the key decisions |
| --- | --- |
| **M0** | Hardware audit; a minimal renderer in C on DRM/GBM/EGL/OpenGL ES 2.0 (raylib was evaluated and not used); GPU capture and the automated toolchain |
| **M1** | NASA Blue Marble surface textures, real UTC lighting, the day–night line, city lights and atmospheric scattering |
| **M2** | Touch drag with inertia, the NOAA aurora, thunderstorm flashes, the precision bezel and the overall visual hierarchy |
| **v0.2** | CelesTrak orbital elements and our own SGP4 implementation; the live ISS orbit |
| **v0.3** | Cloud shadows on the surface, sun glint on the ocean, Tiangong and the Hubble Space Telescope |
| **v0.4** | Live clouds composed from recent satellite imagery, with smooth updates, staleness checks and an offline fallback |

![Evolution of the Raspberry Pi version](/media/pocketearth/05-pi-evolution.png)

*All four are GPU captures from the Raspberry Pi (640×480). Top left: M0, a wireframe sphere and the bezel. Top right: M1, textures and real lighting. Bottom left: M2, bezel, aurora and city lights. Bottom right: v0.4, live clouds, sun glint and a satellite orbit.*

Almost every feature went through repeated visual tuning against the performance budget. The aurora is a good example. At first it was a green band painted on the surface, but seen from space a real aurora has obvious height. After my feedback it went through several rounds: vertical curtains, a layered emitting volume, internal turbulence and falloff at the edges. I also lowered its brightness and speed against real astronaut photography, so that it would not turn into a cheap game effect.

![Three iterations of the aurora on the Raspberry Pi](/media/pocketearth/06-pi-aurora-iterations.png)

*Three rounds on the same day: a flat band, then vertical curtains, then a layered emitting volume (green below and red above, for the 557.7 nm and 630.0 nm oxygen lines).*

Cloud shadows are a typical trade-off. At true atmospheric scale, the offset of a cloud's shadow is invisible on a 2.8-inch screen. I compared cloud-top heights of ×0, ×1, ×2 and ×4 on the device and chose ×2. It gives up a little physical accuracy and gains a clear sense of depth between clouds and surface, and the documentation marks it as an artistic exaggeration.

![A/B comparison of cloud shadow height](/media/pocketearth/07-pi-cloud-shadow-ab.png)

*Cloud shadow A/B: no offset / ×2 (20 km) / ×4 (40 km). ×2 was chosen.*

All of this was squeezed out of a tight budget. 60 fps means 16.7 ms per frame, and the full scene takes 13–15 ms on this GPU. Measurements showed that the fragment shader is limited by texture bandwidth: one more full-disc texture fetch costs about 0.6–0.8 ms. So smoothly varying terms moved to the vertex shader, the water mask was packed into the same texture as the city lights, and the day map switched to ETC1 compression (GPU memory 11 MB → 1.4 MB). That is what paid for the cloud shadows. Satellite positions do not come from a live external API either: the device fetches orbital elements once every four hours and propagates them itself with SGP4. The result matches Vallado's reference output to 5×10⁻⁹ km and is within about 0.03° of the publicly reported live ISS position.

### Acceptance on the real device

![PocketEarth running on the Raspberry Pi](/media/pocketearth/18-pi-device-running.jpg)

*The real device. Left: at rest, with UTC and the currently focused satellite in the corners. Right: after a touch, Exit and the bezel labels appear, and the auroral ring is clearly visible.*

Before deployment, v0.4 passed a long continuous run on the device's LCD: a steady 30 fps at rest (the idle rate), an immediate return to 60 fps on touch, an SoC temperature of 55–58.5 °C, no memory leak trend, and a clean recovery of the original terminal on exit. It was then deployed to the device as Pi v1.0, and the development launcher and its permissions were removed from the Pi. At that point PocketEarth stopped being a proof of concept and became an interactive piece that runs reliably on tiny hardware.

---

## 05. From PocketPI to Apple: rethinking, not just porting

After seeing the finished piece on the Raspberry Pi, I realised the idea should not stay on one small screen. On Apple silicon, with a larger display, high-resolution textures and the dynamic range of Liquid Retina XDR, it could be an excellent macOS app.

For this second phase I did not start over. The logic that had been tied to the Pi renderer (Sun position, geometry, orbit propagation, aurora and cloud processing) was first split out into C core modules with no graphics dependency. Each split had a golden test recorded beforehand, so the Pi's behaviour stayed unchanged. The graphics layer is separate per platform: the Pi keeps OpenGL ES 2.0 and GLSL, and macOS uses native Objective-C, Metal and MSL. To keep the character of the Earth intact, the shaders were ported one-to-one first and then compared pixel by pixel at a fixed time and viewpoint. After RGB565 quantisation and low-pass filtering, the first Mac build differed from the Pi reference by a median of about one quantisation level over the globe. Only after that parity did the Mac-only work begin: 8K and 16K textures, XDR highlights, airglow on the night limb, and meteors.

![Pixel comparison between the Mac and the Raspberry Pi](/media/pocketearth/08-mac-pi-parity.png)

*Same UTC, same viewpoint. Left: the Raspberry Pi reference capture. Centre: the first Mac (Metal) output. Right: the difference. The globe itself is almost zero; what remains is the bezel, satellite orbit and aurora, which had not been ported yet.*

### Redesigning light for XDR

XDR was the feature I looked forward to most on the Mac, and the first real test was sobering: raising the brightness of everything that glows only ruins the mood. In the first EDR implementation the city lights were much brighter, and the whole night side became harsh and noisy. The deep, quiet look of the Earth seen from space was gone.

I changed the approach. City lights stay inside the SDR range. The XDR range is reserved for sun glint on the ocean, the sunlit edge of the atmosphere, bright spots in the aurora and the brief flash of lightning. Interface symbols (text, graduations, orbit lines) never exceed SDR white. Later additions were a dark adaptation modelled on the eye (stars slowly appear while you look at the night side) and a restrained sunrise flare when the view turns from the dark side toward the Sun. Here XDR is a tool for redistributing visual weight: it separates the brightness levels of physical light sources, and it does not raise overall exposure.

There was an engineering bill as well. Uncompressed 8K textures pushed the process past 700 MB of memory; memory-mapped loading and ASTC compression brought it down to about 456 MB.

---

## 06. Extending the Experience: from a window to a live desktop

The Mac version started as an ordinary windowed app. After using it for a while I felt that PocketEarth belongs on the desktop itself, without a window the user has to keep open.

That became the Live Wallpaper mode: a separate rendering layer behind the desktop icons. It does not change the user's system wallpaper setting and does not interfere with icons, the Dock or the menu bar. A menu bar item gives access to the controls and switches between two modes, and holding Option lets you drag the Earth directly on the desktop:

* **Zen Mode**: no text and no graduations. Only the Earth and its natural phenomena.
* **Chronometer Mode**: the full precision bezel, real UTC time, solar values and satellite tracks.

![Zen and Chronometer modes](/media/pocketearth/09-zen-chronometer.jpg)

*The same moment and viewpoint: Zen on the left, Chronometer on the right.*

![Live wallpaper mode](/media/pocketearth/10-live-wallpaper.jpg)

*Live wallpaper: the rendering layer sits below the desktop icons, and the menu bar and Dock work as usual.*

### From a visual prototype to everyday software

Real-time 3D rendering in the desktop background runs straight into multi-display pacing, memory and power. At first, with three screens rendering at once, the screens blocked one another's frame pacing and some of them dropped to 53–57 fps. Giving each view its own `CAMetalDisplayLink` brought all three to a steady 60 fps. We also tried sharing render targets between screens to save GPU memory. The captures looked fine, but the real displays showed a distorted picture, and the optimisation was reverted. That became a rule: any change to wallpaper rendering is checked on the physical screens. The wallpaper also pauses automatically when it is covered by a full-screen or maximised window, and when the Mac is locked or asleep.

In a long run on three screens the mean frame rate was 59.96 fps. Smoothness has a price, though: a controlled A/B test showed that three wallpapers at 60 fps raise the power draw of the whole machine by about 11 W (13.6 → 24.5 W). I chose to keep 60 fps, left an idle rate for a later version, and recorded the number in the project documentation. For software that lives in the background all day, the balance between performance and energy still has room to improve.

Deciding what not to ship was a product decision too. A screen saver version was finished and tested on my own Mac, but the Mac App Store does not allow an app to install code into system locations. So 1.0 ships the app alone (window and live wallpaper), and the screen saver is on hold.

---

## 07. Visual Direction: shaping the look through feedback

My way of working is to drive the engineering with a clear visual expectation, not to tick off a feature list. Before each iteration I collect real space photography or generate AI concept images, and compare them with what Claude Code produced. References are for structure and physical plausibility (geometry, cloud positions, shadow lengths, the layering of the twilight arc), not targets for colour temperature or exposure. Three cases show this process best.

### A. Aurora: from a flat band to upright curtains

The Pi's aurora had volume, but on a high-resolution Mac display the horizontal emitting layers looked like a flat sticker when seen at a low angle. I brought astronaut photographs of the aurora taken from the ISS and asked for a change: from the side, the rays standing along the magnetic field must be visible. The Mac version then added thin vertical curtains on the bright arcs, with a strength that depends on the viewing angle. From above it is still a soft broad band; lower the camera toward the limb and separate upright rays appear. Later I found it too dominant during strong geomagnetic storms and had its gain reduced. This was about more than fine detail. It makes the same natural phenomenon spatially consistent from different viewpoints.

![The aurora before and after the curtains](/media/pocketearth/11-aurora-curtains-before-after.png)

*The aurora seen near the limb. Top: horizontal emitting layers only. Bottom: with the vertical curtains added.*

### B. Live clouds: no detail that is beautiful but false

The first Mac version used a live cloud map of about 2K, which looked less solid up close than the static 8K cloud map. To sharpen it, we tried extracting the high-frequency texture of the static map and adding it to the live clouds. The picture became sharper at once, and I still rejected it: those fine cloud filaments came from some moment in the past and were not the structure of today's clouds. Mixing in false data for the sake of looks goes against what PocketEarth stands for. Five days later we upgraded the data relay to deliver an 8K detail layer from the same observation. The client also checks that the two images belong to the same observation and skips the detail if they do not. **A better picture must not be paid for with invented observations.**

![Static and live cloud maps](/media/pocketearth/12-clouds-static-vs-live.png)

*Left: the static NASA cloud map. Centre: the live cloud map. Right: live clouds with static detail added. It is the sharpest of the three, but that detail is not today's clouds, so it was rejected.*

### C. Instrument design: information that means something and stays out of the way

Inspired by precision mechanics, the early interface carried quite a few moving graduations, thunderstorm reticles and decorative readouts. Over long use I found that more elements only wear on the eye, and I removed many symbols that were there for show. In Orbit View, for example, a corner used to read `VIEW 5000 KM` with the orbit parameters. Ordinary users do not care about renderer parameters, so I replaced them with the name of the region below the camera, the day or night state and a note on natural phenomena (for example `RED SEA` / `DUSK · THUNDERSTORMS`). That turned camera parameters into a description of the Earth itself.

![The layer breakdown in the launch film](/media/pocketearth/14-anatomy-exploded.jpg)

*"Seven layers, one instrument": the exploded view from the 1.0 launch film. Each layer is labelled with its data source.*

---

## 08. Orbit View: a real change of design direction

In November 2026 we started on a view much closer to the surface. The first idea was simple: recreate what an astronaut sees from the ISS window, looking down from low Earth orbit on three-dimensional clouds and cities.

That route soon hit a wall. The resolution and vertical information of the available global cloud data cannot carry convincing three-dimensional clouds at close range. We tried volume rendering from infrared cloud-top heights, multiple scattering, procedural noise and cloud layering in quick succession. Each could look convincing in a single frame, but at global scale the result was full of paper-thin sheets, foam, repeating texture and edge artefacts.

![The abandoned photorealistic low-orbit route](/media/pocketearth/15-leo-realistic-abandoned.jpg)

*One A/B set from the photorealistic route. Top left is the NASA ISS photograph used as a structural reference (ISS069-E-88621); the others are several of our cloud rendering approaches. The gap is plain to see.*

After several rounds of A/B comparison, on November 8 I decided to drop the attempt to approach ISS photography (the experimental code is preserved under the tag `archive/leo-realistic`) and return to what PocketEarth does best: an orbital viewing window that combines space photography with the feel of a precision instrument. The new approach keeps the real surface, recent satellite clouds, lighting and space weather data. It uses a more restrained 2.39:1 widescreen frame, fine coastlines, real terrain relief and a calm colour grade, and removes the thunderstorm crosshairs, contour lines and artificial noise that stole attention. **Artistic detail is allowed only on top of real data: terrain elevation yes, pure noise no.**

The final Orbit View places the camera at an artistic altitude of about 5,000 km on a great-circle orbit inclined at 55°, shifting about 24° east on each revolution to cover more of the globe. It no longer pretends to be a camera on the space station. It is a designed vantage point: the camera moves, while sunlight and natural data still follow real time. Before it went into the release build it also had a dedicated optimisation pass: GPU resources in the benchmark scene went from about 660 MB to 433 MB, and median GPU frame time from 2.10 ms to 1.82 ms. This detour taught me that recognising a technical route that has drifted from the original intent, and cutting it in time, is part of product judgement.

![The final Orbit View](/media/pocketearth/16-orbit-view.jpg)

*The final Orbit View, flying along the day–night line. The instrument layer sits inside the black bars.*

---

## 09. From Prototype to Product: making real data reliable

As PocketEarth approached a public macOS beta, engineering problems that a single-machine prototype had hidden came to the surface. A public app built on live data has to look good, and it also has to survive upstream outages, delays, licence terms and service costs.

### From direct client requests to one data relay

Early versions had the client request several upstream sources directly. To reduce the load on the client and meet the licensing requirements of a public release, we built an hourly data conversion pipeline on GitHub Actions that distributes preprocessed data to clients through Cloudflare R2 and its CDN. Soon after launch it turned out that GitHub's scheduled triggers are not punctual, so a Cloudflare Worker cron now triggers the job every hour and GitHub's own schedule is the backup.

Thunderstorm data is one example. The prototype called the Open-Meteo API directly. When preparing for the App Store, its free tier turned out not to allow commercial use, so the upstream changed to ECMWF Open Data (CC BY 4.0), which does, and the server now compiles the model data into a lightweight format ahead of time. (Note: lightning in the app is an artistic simulation based on modelled thunderstorm areas, not a replay of individual observed strikes.)

### The stale cloud map

On November 7, 2026, during the public beta, we had a typical data incident. A routine check before uploading a new build found that the upstream cloud map we depended on had not changed for more than two days. The relay faithfully reported "not modified" and the client worked normally, but users were looking at clouds from two days earlier. For a product that promises the Earth as it is now, that is fatal.

The same day we evaluated the alternative sources (update frequency, global coverage, cost of access, latency and how the result looks) and switched to NOAA GMGSI, the global mosaic of geostationary satellite imagery. The server now composes one global cloud map every hour, and what users see is typically real cloud cover from one to two hours ago. I also checked the result against the cloud maps in Apple Weather. Because the switch happened in the relay, the builds already in testers' hands recovered without an update.

![Cloud map A/B before and after the source change](/media/pocketearth/13-clouds-gmgsi-ab.jpg)

*A/B at the source change: the previous source / GMGSI with a direct mapping / GMGSI with a tone curve. The goal was an unchanged overall look after the switch.*

We used the occasion to make the whole chain honest. The real observation time is written into the cloud map; the client judges freshness by observation time, not download time, and fades back to the static clouds when the map is too old; and the server ends every run with a health check of the public data (freshness, format, cache headers). For a product driven by live data, **the freshness and honesty of the data chain are themselves the foundation of the user experience.**

---

## 10. Public Beta: letting real users judge the work

On November 4, 2026, the first Mac build of PocketEarth was uploaded to TestFlight. On November 5 it passed Beta App Review and the public link opened. For the first time the project left my own taste loop and met real users, with all their different hardware and habits:

* **Per-display control**: a tester reported that the Mac ran warm with the live wallpaper on all three screens and wanted it on only some of them. We added a separate switch for each display.
* **A switch for XDR highlights**: some users found the XDR highlights too bright. I like this high dynamic range lighting a lot, and I still added an HDR Highlights switch in Settings, leaving the choice to the user's own eyes.
* **Restraint and the roadmap**: a tester asked for a close view of part of the Earth, like the opening of the teaser. After evaluating it I did not force it into the release cycle and put it on the roadmap.

### Getting the work in front of more people

Beyond development, I also directed and approved the films. I did not want a dry feature recording. The film itself had to carry the quiet character of the product. Both films (the beta teaser and the 1.0 launch film) come in landscape and portrait, in English and Chinese. The footage is rendered frame by frame by the app's own renderer, together with real macOS desktop footage. The launch film opens with a time-lapse, "one day of sunlight, in ten seconds". It carries a TIME-LAPSE label on screen the whole time, and the next caption reads "In the app, the light follows the real time". Even the marketing may not break the rule. I gave notes version by version on camera speed, the timing of cuts and the typography of captions, and prepared copy in both languages for Xiaohongshu, YouTube Shorts, Instagram Reels and Reddit. Everything comes back to one line:

> **The camera moves, not the Earth.**

![The night side in Zen mode](/media/pocketearth/17-zen-night.jpg)

---

## 11. Outcomes: from a hobby experiment to a release candidate

As of November 12, 2026, PocketEarth has grown from a chance experiment on a 2.8-inch screen into a complete piece of hardware and software across Raspberry Pi and Apple silicon.

| Area | Delivered so far |
| --- | --- |
| **Raspberry Pi** | v1.0 deployed on the device after a long stability run; v1.1 adds meteors and night-limb airglow and uses the data relay |
| **macOS** | Native Metal renderer; window, full screen and live wallpaper; Globe and Orbit views |
| **Graphics and look** | Earth textures up to 16K, selective XDR highlights, upright aurora curtains, live clouds and satellite orbits |
| **Live data relay** | NOAA, ECMWF and CelesTrak sources; CDN delivery, cache fallback and health checks |
| **Product and controls** | Zen / Chronometer modes, per-display control, an Energy Saver switch, English and Simplified Chinese |
| **Public beta** | Public TestFlight link opened November 5; 186 testers by November 10 |
| **App Store** | 1.0 (build 9) submitted for review on November 10, released on December 1; free, no account, no data collected |
| **Brand and launch** | Product website, a teaser and a launch film in two languages, posts across several communities and a feedback loop |

These numbers do not amount to commercial success or long-term retention. They do record how a small idea went through a hardware prototype, graphics work, visual refinement, data infrastructure, public testing and release preparation. Looking back, my contribution was not the number of lines I typed. It was keeping the product's aesthetic boundaries clear, seeing the gap between the current picture and the intended one, and carrying the project past one engineering obstacle after another.

---

## 12. Reflection: AI changed how it was built, not who decides

PocketEarth is the first time I have taken a product all the way from a spark to a store submission. I have a Computer Science degree and a long-standing interest in photography. I am not a trained designer, and I did not hand-write most of the low-level code in this graphics engine. But a technical background, together with years of attention to light, composition, colour and space in photography, meant that I knew exactly what picture I wanted. Claude Code carried me over an implementation threshold that used to require a senior graphics programmer.

Going through it shows that AI-native development is not "give the AI one sentence and wait for the result". It asks more of the creator: to describe the goal precisely, to judge whether a rendered result is truthful, to understand the physical limits of hardware and data, to cut the routes that lead nowhere, and to decide where the next iteration's effort should go.

Three lessons stayed with me:

1. **A good product often starts in a small, concrete experience.** PocketEarth was not derived from an industry report or a competitor's feature table. It came from the moment I saw NASA's Earth on a 2.8-inch screen. Staying alert to real experiences is the best source of ideas.
2. **Taste has to become engineering decisions that can be verified.** Saying "it doesn't look good" or "the colour is off" achieves nothing. What improves a product is saying where it breaks physics, why it spoils the mood, and what the objective acceptance criteria for the next version are.
3. **The core value of AI-native work is a rebuilt engineering loop.** With remote builds, runs on the device, GPU captures and crash recovery in Claude Code's hands, and an operating contract that spells out the boundaries, I could step away from low-level debugging and put my effort into ideas, interaction and quality, while tests on real hardware set the floor for the AI's engineering.

> I didn't start with a plan to build an Earth app. I started with a moment of wonder on a tiny screen, and kept following it until it became a product.

---

## Appendix: project timeline

| Date | Milestone |
| --- | --- |
| 2026-10-31 | First commit. M0 (hardware audit, GLES2 renderer, GPU capture), M1 (textures and real lighting) and the M2 aurora iterations, all on the same day |
| 2026-11-01 | Raspberry Pi v0.2–v0.4: SGP4 and the ISS, cloud shadows and sun glint, live clouds; Pi v1.0 deployed; macOS port plan approved |
| 2026-11-02 | macOS M0–M3: Metal Earth and pixel parity, all natural phenomena and live data, EDR visual review, screen saver |
| 2026-11-03 | Live wallpaper (multiple displays, pause policy, energy A/B) |
| 2026-11-04 | Live wallpaper merged; App Store build, sandbox, icon, ECMWF relay; first TestFlight build |
| 2026-11-05 | R2 data relay live; website and teaser; TestFlight public beta opens |
| 2026-11-07 | Stale upstream cloud map found, switched to NOAA GMGSI the same day; 8K cloud detail; Pi v1.1 |
| 2026-11-08 | Photorealistic low-orbit route abandoned and archived |
| 2026-11-09 | Orbit View finalised, optimised and released to the public beta (build 7) |
| 2026-11-10 | App Store 1.0 (build 9) submitted for review; launch film finalised |
| 2026-11-12 | Health check for the data relay goes live |
