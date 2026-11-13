---
title: "PocketPi & PocketPlay"
tagline: "一台能放进口袋的 Linux 掌机，一个专为 2.8 英寸触摸屏定制的播放器，以及意外催生出 PocketEarth 的那个瞬间。"
summary: "PocketPi 是用 Raspberry Pi Zero 2 W、2.8 英寸触摸屏和电池板组成的掌上设备。它彻底抛弃了桌面环境，直接在底层跑带虚拟键盘的触摸终端。PocketPlay 则是我基于 mpv 为它定制的播放器：走 DRM/KMS 直出画面、开启 H.264 硬件解码，并配了一套手写的触摸控制器，支持本地视频和 HLS 流媒体。为了让这两套东西顺畅跑起来，我花了大量时间在底层调试显示、字体和输入驱动。而用它播放 NASA 地球影像的那个瞬间，最终让这台小机器走向了 PocketEarth。"
kind: hardware
order: 4
year: "2026"
tags: [Raspberry Pi, 嵌入式 Linux, C, Python, Ctx, Linux Framebuffer, DRM/KMS, mpv, FFmpeg, 触摸输入]
facts:
  - { label: 时间, value: "2026 年 10 月" }
  - { label: 硬件, value: "Raspberry Pi Zero 2 W，2.8 英寸 480×640 触摸屏，UPS-Lite 电池板" }
  - { label: 系统, value: "Debian 13，无桌面环境；Ctx 终端直接渲染到 Linux framebuffer" }
  - { label: 播放器, value: "mpv，DRM/KMS + OpenGL 输出；H.264 走 V4L2 M2M 硬件解码；Python 触摸控制器通过 JSON IPC 控制" }
  - { label: 类型, value: "嵌入式 Linux / 硬件原型" }
  - { label: 后续, value: "PocketEarth" }
cover: /media/pocketpi/pocketpi-hero.jpg
coverAlt: "桌面上的 PocketPi，终端里显示着 fastfetch 的输出"
---

## PocketPi：一台能握在手心里的终端

我一直想做一台真正能用的口袋 Linux 电脑，但又不想让笨重的桌面 GUI 拖慢系统。于是我让 PocketPi 直接在 Linux framebuffer 上运行轻量级图形与终端框架 [Ctx](https://ctx.graphics)。Ctx 本身不是我写的，我的工作是把它移植到这套硬件上，一路改代码、调参数，直到它在这块小屏幕上表现正常。

<figure class="photo"><div class="cols-2"><img src="/media/pocketpi/pocketpi-typing.jpg" alt="在屏幕键盘上输入命令" /><img src="/media/pocketpi/pocketpi-htop.jpg" alt="PocketPi 上运行的 htop" /></div><figcaption>左：在改造后的虚拟键盘上敲命令。右：真机跑起来的 htop。</figcaption></figure>

整个项目最耗精力的部分都在这里，而且做的几乎都是偏底层的工作，跟上层应用几乎没关系：

- **Framebuffer 花屏。** 最早跑起来的时候，满屏都是错乱的色块。我只能往 framebuffer 里直接填纯色，先搞清楚到底是屏幕驱动没配对，还是上层渲染出了问题，再去逐个核对几何尺寸、像素格式和刷新逻辑。
- **字形损坏。** 有一段时间终端里的字全成了乱码。排查后发现换字体根本没用，真正的原因在 Ctx 内部：字体数据和字形绘制指令里的坐标值在传输中损坏了。
- **旋转与触摸对齐。** 这块屏幕物理上是竖屏，但我习惯横着拿。画面旋转之后，触摸屏上报的原始坐标也得重新做矩阵映射，否则点击位置会偏移。
- **屏幕键盘改造。** 在 2.8 英寸的屏幕上盲打太痛苦了。我直接改了 Ctx 内置键盘的源码，重新调整了按键布局和输入响应逻辑，才算能正常敲命令。

到了 10 月 28 日，显示方向、触摸映射、键盘输入和画面渲染终于全部跑通，`htop`、`fastfetch` 这类日常工具都能正常运行了。

<figure class="photo"><img src="/media/pocketpi/pocketpi-ups.jpg" alt="PocketPi 的背面，可以看到 UPS-Lite 电池板" /><figcaption>硬件堆叠的背面：Pi Zero 2 W 底下挂着带电池的 UPS-Lite 扩展板。</figcaption></figure>

## PocketPlay：复用成熟引擎，把力气花在交互上

终端可以正常使用之后，我开始考虑这块屏幕还能做些什么，第一个想到的就是看视频。做 PocketPlay 时我没去重造播放器或解码管线的轮子，而是直接以 **mpv** 为基础。mpv 本身极其稳健，又有 FFmpeg 的格式支持，本地视频和网络流媒体都能直接交给它处理。这样我就能腾出手来，专心解决这台掌机独有的问题：怎么把画面直接渲染上屏幕，以及怎么用触摸控制播放。

- **画面直出。** 既然没有桌面环境，mpv 就直接走 DRM/KMS 配合 OpenGL 往屏幕上画，省去了一切中间层（Wayland/X11 compositor）开销。
- **硬件解码。** 遇到 H.264 视频时，优先调用 FFmpeg 的 V4L2 M2M 解码器，交给树莓派自带的 VideoCore 硬件处理；遇到硬件解码不支持的编码，再回退到软解。
- **自研触摸控制器。** 我用 Python 写了个独立的控制程序：底层通过 evdev 直接读取汇顶（Goodix）触摸屏的原始事件，中间通过 JSON IPC 给 mpv 发指令，上层则利用 ASS 字幕层把 UI 控件直接叠加画在视频画面上。
- **屏幕控制权交接。** 平时屏幕归跑在 framebuffer 上的 Ctx 终端管；点开视频时，播放器自动接管显示设备，退出播放后再把屏幕干净地还给终端。

现在的 PocketPlay 既能播本地片源，也能直接拉 HLS（M3U8）流。轻触屏幕就会呼出控制面板：播放/暂停、前后快进 10 秒、连四小时长的流媒体都能顺滑拖动的进度条，外加音量和背光亮度滑块。面板上还做了一个 Fit / Fill 切换开关，用来决定是保留完整画幅还是裁切铺满——如果拿来放 4:3 的老片子，切到 Fill 模式刚好完全铺满整块屏幕，没有黑边。

<figure class="photo"><div class="cols-2"><img src="/media/pocketpi/pocketplay-fit.jpg" alt="Fit 模式下的 PocketPlay 控制层" /><img src="/media/pocketpi/pocketplay-fill.jpg" alt="Fill 模式下的 PocketPlay 控制层" /></div><figcaption>播放 HLS 流媒体时呼出的触摸控制层。左：Fit 模式保留完整画幅。右：同一条流稍后画面的 Fill 铺满模式。</figcaption></figure>

## 这块小屏幕真正让我惊艳的瞬间

在给 PocketPlay 做测试的时候，我放了一段 NASA Artemis 登月计划的宣传片。片子里有一个镜头是悬浮在深邃纯黑太空中的地球——当它亮起在这块像素密集的 2.8 英寸小屏上时，视觉冲击力远超我的预期。那一刻你不会觉得自己在看一段视频，反而觉得掌心里突然开了一扇望向太空的舷窗。

<figure class="photo"><img src="/media/pocketpi/pocketplay-artemis-earth.jpg" alt="PocketPlay 播放 NASA Artemis 影片中的地球镜头" /><figcaption>让后续一切想法萌芽的那个镜头。PocketPlay 正在播放本地测试片；画面源自 NASA。</figcaption></figure>

在这个画面出现之前，我脑子里想的一直是“怎么把这台微型 Linux 电脑变得更好用”；但在那之后，问题彻底变成了“究竟什么样的内容，才适合这么小的一块屏幕”。答案显然不是再多装几个命令行工具，而是后来的 [PocketEarth](/zh/projects/pocketearth/)——一个彻底独立出来的项目，有自己独立的渲染器，专门用来实时绘制此时此刻的地球，后来还发展成了一款原生的 macOS 应用。

<figure class="photo"><img src="/media/pocketpi/pocketearth-on-pi.jpg" alt="在 PocketPi 上运行的 PocketEarth" /><figcaption>如今的同一台小机器：直接从 PocketPi 终端里敲命令启动的 PocketEarth。</figcaption></figure>