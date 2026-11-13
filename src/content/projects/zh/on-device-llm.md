---
title: iPhone 端侧 LLM 推理
tagline: "在手机上跑 LLM，CPU 有时比 GPU 更快——以及当我们尝试把计算图拆给 CPU 和 GPU 协同执行时发生了什么。"
summary: "剖析 llama.cpp 在 iPhone 15 Pro 上的真实推理瓶颈。面对 10 亿参数模型，双线程 CPU 跑赢了 Metal GPU；我们在将开销定位到矩阵乘法后，重写了计算图调度器以并发执行独立算子，并实测了跨 CPU 与 GPU 异构调度的效果与代价。"
kind: research
order: 3
year: 2024–2025
tags: [llama.cpp, iOS, 高效推理, 异构计算]
stats:
  - { value: "17.0", label: "tokens/s，CPU 两线程，F16" }
  - { value: "12.8", label: "tokens/s，GPU，同一模型" }
  - { value: "87.6%", label: "的 prefill 时间花在矩阵乘法上" }
  - { value: "25", label: 引用数 }
facts:
  - { label: 论文, value: "Challenging GPU Dominance: When CPUs Outperform for On-Device LLM Inference. arXiv:2505.06461，2025 年 5 月。" }
  - { label: 作者, value: "Haolin Zhang、Jeff Huang（Texas A&M University）" }
  - { label: 设备, value: "iPhone 15 Pro：A17 Pro，2 个性能核 + 4 个能效核，8 GB 内存，iOS 18.2.1" }
  - { label: 推理引擎, value: "llama.cpp（commit 8648c52），GPU 走 Metal 后端" }
  - { label: 模型, value: "Qwen2-0.5B / 1.5B，Llama-3.2-1B / 3B / 8B，Mistral-7B；F16、Q8、Q4 三种精度" }
links:
  - { label: arXiv 2505.06461, url: "https://arxiv.org/abs/2505.06461" }
  - { label: GitHub 上的完整计算图, url: "https://github.com/Chrisz236/llama.cpp_tech_report/tree/main/graphs" }
---

## 01. 问题

做端侧推理时，大家通常有个默认前提：GPU 并行度高，跑语言模型肯定最快。随着 Llama 3.2、Qwen2、Phi 这类小模型可以直接塞进手机，本地推理省去了云端开销，兼顾了隐私与延迟。但真要在手机上部署，底层到底该调哪个计算后端，成了一个必须实测的工程问题。

为了验证这个假设，我们在 iPhone 15 Pro 上用 llama.cpp 跑了六个模型，对比了 Metal GPU 和 1 到 6 线程 CPU 的表现。实测数据表明，“无脑上 GPU”在移动端并不总是成立。

## 02. 实验设置

所有配置均在真机上跑完。核心指标是每秒生成的 token 数（tokens/s），输入固定为 7 个 token 的提示词（"The meaning of life is"），每组配置取五次运行的平均值。

| 项目 | 选择 |
| --- | --- |
| **设备** | iPhone 15 Pro，A17 Pro（ARM v8.6-A），2 个性能核 + 4 个能效核，8 GB 内存 |
| **引擎** | llama.cpp，基于 commit `8648c52` 构建 |
| **模型** | Qwen2-0.5B、Llama-3.2-1B、Qwen2-1.5B、Llama-3.2-3B、Mistral-7B-v0.1、Llama-3.2-8B |
| **精度** | F16、8 位量化（Q8）、4 位量化（Q4） |
| **后端** | 启用 GPU（默认），或纯 CPU 的 1 到 6 线程 |
| **散热** | 手机全程置于冰块降温的环境中，排除发热降频对跑分的干扰 |

## 03. CPU 赢在哪里

跑 Llama-3.2-1B（F16）时，双线程 CPU 拿到了 **17.0** tokens/s，而 GPU 只有 **12.8**。在这套大家普遍认为 GPU 稳赢的配置上，CPU 反而快了 1.33 倍。

<figure class="chart"><svg viewBox="0 0 760 400" role="img" aria-label="Llama-3.2-1B 在不同后端下的每秒 token 数"><line class="grid" x1="60" x2="700" y1="330.0" y2="330.0" /><text class="axis" x="48" y="334.0" text-anchor="end">10</text><line class="grid" x1="60" x2="700" y1="270.0" y2="270.0" /><text class="axis" x="48" y="274.0" text-anchor="end">15</text><line class="grid" x1="60" x2="700" y1="210.0" y2="210.0" /><text class="axis" x="48" y="214.0" text-anchor="end">20</text><line class="grid" x1="60" x2="700" y1="150.0" y2="150.0" /><text class="axis" x="48" y="154.0" text-anchor="end">25</text><line class="grid" x1="60" x2="700" y1="90.0" y2="90.0" /><text class="axis" x="48" y="94.0" text-anchor="end">30</text><line class="grid" x1="60" x2="700" y1="30.0" y2="30.0" /><text class="axis" x="48" y="34.0" text-anchor="end">35</text><line class="split" x1="113.3" x2="113.3" y1="30" y2="330" /><text class="axis" x="60.0" y="352" text-anchor="middle">GPU</text><text class="axis" x="166.7" y="352" text-anchor="middle">1</text><text class="axis" x="273.3" y="352" text-anchor="middle">2</text><text class="axis" x="380.0" y="352" text-anchor="middle">3</text><text class="axis" x="486.7" y="352" text-anchor="middle">4</text><text class="axis" x="593.3" y="352" text-anchor="middle">5</text><text class="axis" x="700.0" y="352" text-anchor="middle">6</text><text class="axis dim" x="60.0" y="372" text-anchor="middle">Metal</text><text class="axis dim" x="433.3" y="372" text-anchor="middle">CPU 线程数</text><text class="axis dim" x="60" y="18">tokens / s</text><polyline class="s q4" points="166.7,218.4 273.3,94.8 380.0,70.8 486.7,64.8 593.3,86.4 700.0,130.8" /><circle class="p q4 gpu" cx="60.0" cy="48.0" r="4" /><circle class="p q4" cx="166.7" cy="218.4" r="3" /><circle class="p q4" cx="273.3" cy="94.8" r="3" /><circle class="p q4" cx="380.0" cy="70.8" r="3" /><circle class="p q4" cx="486.7" cy="64.8" r="3" /><circle class="p q4" cx="593.3" cy="86.4" r="3" /><circle class="p q4" cx="700.0" cy="130.8" r="3" /><text class="name q4" x="708" y="134.8">Q4</text><text class="val q4" x="72.0" y="52.0" text-anchor="start">33.5</text><polyline class="s q8" points="166.7,182.4 273.3,114.0 380.0,120.0 486.7,129.6 593.3,166.8 700.0,190.8" /><circle class="p q8 gpu" cx="60.0" cy="175.2" r="4" /><circle class="p q8" cx="166.7" cy="182.4" r="3" /><circle class="p q8" cx="273.3" cy="114.0" r="3" /><circle class="p q8" cx="380.0" cy="120.0" r="3" /><circle class="p q8" cx="486.7" cy="129.6" r="3" /><circle class="p q8" cx="593.3" cy="166.8" r="3" /><circle class="p q8" cx="700.0" cy="190.8" r="3" /><text class="name q8" x="708" y="194.8">Q8</text><text class="val q8" x="72.0" y="179.2" text-anchor="start">22.9</text><polyline class="s f16" points="166.7,306.0 273.3,246.0 380.0,247.2 486.7,252.0 593.3,277.2 700.0,309.6" /><circle class="p f16 gpu" cx="60.0" cy="296.4" r="4" /><circle class="p f16" cx="166.7" cy="306.0" r="3" /><circle class="p f16" cx="273.3" cy="246.0" r="3" /><circle class="p f16" cx="380.0" cy="247.2" r="3" /><circle class="p f16" cx="486.7" cy="252.0" r="3" /><circle class="p f16" cx="593.3" cy="277.2" r="3" /><circle class="p f16" cx="700.0" cy="309.6" r="3" /><text class="name f16" x="708" y="313.6">F16</text><text class="val f16" x="72.0" y="300.4" text-anchor="start">12.8</text><text class="val f16 hi" x="273.3" y="235.0" text-anchor="middle">17.0</text><text class="val q4" x="486.7" y="54.8" text-anchor="middle">32.1</text><text class="val q8" x="273.3" y="133.0" text-anchor="middle">28.0</text></svg><figcaption>iPhone 15 Pro 上的 Llama-3.2-1B 实测表现（按论文数据重绘）。F16 精度下 CPU 在两线程时达到峰值 17.0 tokens/s，高于 GPU 的 12.8；Q4 精度下 GPU 则微弱领先（33.5 对 32.1）。</figcaption></figure>

横向对比全部六个模型，可以看到三条清晰的规律：

- **小模型更适合跑在 CPU 上。** Qwen2-0.5B（Q4）在双线程 CPU 上能跑到 49.4 tokens/s，而 GPU 是 37.6，CPU 快了 1.31 倍。只有当模型规模跨过约 15 亿参数后，GPU 的吞吐量优势才稳定体现出来。
- **CPU 线程数并非越多越好。** 小模型在切到 2 线程时吞吐量大幅跃升——这恰好对应 A17 Pro 的 2 个性能核；最佳甜点区落在 2 到 4 线程之间。继续加线程反而会导致性能掉头向下，开满 6 线程往往比单线程还要慢。
- **量化收益直接。** 在内存能装下的前提下，把精度从 F16 压到 Q4，生成速度普遍能翻 1.5 到 2.5 倍。

至于最大的几个模型，则直接撞上了手机的硬件墙。7B 和 8B 模型的 F16 与 Q8 权重超出了 8 GB 内存上限，在 `mmap` 阶段就会报错退出；即便能跑起来，如果只给一两个 CPU 线程，跑满 128 个 token 的上下文也要花掉一分钟以上。

<figure class="plate "><div class="cols-3"><img src="/media/on-device-llm/perf-qwen2-0.5b.png" alt="Qwen2-0.5B" /><img src="/media/on-device-llm/perf-llama-3.2-1b.png" alt="Llama-3.2-1B" /><img src="/media/on-device-llm/perf-qwen2-1.5b.png" alt="Qwen2-1.5B" /><img src="/media/on-device-llm/perf-llama-3.2-3b.png" alt="Llama-3.2-3B" /><img src="/media/on-device-llm/perf-mistral-7b-v0.1.png" alt="Mistral-7B-v0.1" /><img src="/media/on-device-llm/perf-llama-3.2-8b.png" alt="Llama-3.2-8B" /></div><figcaption>六个模型在不同后端（GPU 与 1–6 线程 CPU）及各精度下的吞吐量对比（仅列出未超出内存限制的配置）。</figcaption></figure>

## 04. 时间花在哪里

为了搞清楚背后的原因，我们对 Llama-3.2-1B（F16，CPU）做了算子级剖析（profiling）。结果显示，矩阵乘法（`GGML_OP_MUL_MAT`）吃掉了 prefill 阶段 **87.6%** 和 decode 阶段 **76.2%** 的时间；注意力扩展、RoPE、逐元素运算等其余算子各自只占几个百分点。

<figure class="plate "><div class="cols-2"><img src="/media/on-device-llm/ops-prefill.png" alt="prefill 阶段各算子耗时" /><img src="/media/on-device-llm/ops-decode.png" alt="decode 阶段各算子耗时" /></div><figcaption>prefill（左）与 decode（右）阶段的算子耗时占比分布。</figcaption></figure>

每个 decoder 层包含七次矩阵乘法：自注意力层四次（Q、K、V 投影与输出投影），前馈网络（FFN）三次（up、gate、down）。由于 FFN 的隐藏层维度远大于输入维度，这三次乘法开销最重。把 decode 阶段的每个张量单独拉出来计时还能看到：GPU 算这些矩阵乘法比 1 到 5 线程的 CPU 都要慢，只在其中多数乘法上快过 6 线程的 CPU。

<figure class="plate "><img src="/media/on-device-llm/matmul-decode.png" alt="decode 阶段每次矩阵乘法的平均耗时" /><figcaption>decode 阶段七次矩阵乘法的单次平均耗时，按计算后端分组。</figcaption></figure>

## 05. 重新调度计算图

原版 llama.cpp 会把模型展开成一张有向无环计算图，然后按拓扑序逐个节点往下走。哪怕单个算子内部开了多线程（张量级并行），算子与算子之间依然是严格串行的。

<figure class="plate "><img src="/media/on-device-llm/serial-execution.png" alt="Transformer 块内节点的串行执行" /><figcaption>原版 llama.cpp 在 Transformer 块内的执行方式：严格串行，后一个节点必须等前一个节点算完。</figcaption></figure>

但仔细看计算图就会发现，不少矩阵乘法之间根本没有数据依赖：Q、K、V 读取的是同一份归一化后的输入；FFN 里的 gate 和 up 也是同理。于是我们改写了调度器，让它在遍历计算图时识别出互不依赖的算子分支，把它们并发派发到后端执行——即在“把单次乘法拆开算”的张量级并行之上，再叠加一层“同时跑多次乘法”的图级并行。

<figure class="plate small"><img src="/media/on-device-llm/graph-simplified.png" alt="简化后的 decoder 块计算图" /><figcaption>简化后的 decoder 块计算图。同色节点代表彼此无数据依赖、可并发执行的矩阵乘法。</figcaption></figure>

我们分三个版本逐步验证了这个想法：

| 版本 | 改动 | 吞吐量 |
| --- | --- | --- |
| **基线** | 原版串行执行 | 11.5 tokens/s |
| **V1** | 图级并行：并发调度 Q、K、V 等独立节点 | 约 13 tokens/s |
| **V2** | 图级并行 + 算子内部的张量级并行 | 约 15 tokens/s |
| **V3** | 在 V2 基础上，把并发分支同时派发给 CPU 和 GPU | 约 6 tokens/s |

<figure class="plate "><div class="cols-2"><img src="/media/on-device-llm/sched-baseline-v1.png" alt="基线到 V1" /><img src="/media/on-device-llm/sched-v2-v3.png" alt="V2 到 V3" /></div><figcaption>左：基线到 V1，Q/K/V 从串行改为并发。右：V2 到 V3，将其中一条分支卸载到 GPU 后，吞吐量反而跌至约 6 tokens/s。</figcaption></figure>

我们原本以为 CPU + GPU 齐上阵的 V3 会最快，结果它直接垫底，速度掉了一半以上。我们推测原因主要有三个：

- **内存同步开销。** 尽管 Apple 芯片采用统一内存架构（Unified Memory），但在运行时分配内存、同步 Metal buffer 的开销，在小 batch 的 decode 阶段依然非常可观。
- **跨后端同步等待。** 一边往 GPU 分派 kernel，一边跑 CPU 线程，两边会出现调度冲突，都有一部分时间在空转。
- **小矩阵的 Kernel 启动税。** 小模型单次矩阵乘法的计算量本来就不大，启动一次 Metal kernel 的固定开销很容易盖过 GPU 硬件加速省下的那点时间。

## 06. 局限

这项工作最大的遗憾，是没能在底层彻底解释清楚这些结果的根因，这一点我们在论文里也坦诚交代了。iOS 暴露给开发者的底层剖析工具非常受限：硬件计数器采样没法精确归因到具体函数，而 Apple 的 Metal Debugger 在把庞大的 LLM 推理 trace 从手机往 Mac 导时又频繁崩溃。

此外，目前的数据全部采自一台 iPhone 15 Pro，结论未必能直接照搬到缓存层级、内存带宽和 GPU 架构截然不同的骁龙或 Google Tensor 芯片上。实验全程在冰块降温的环境下进行，排除了日常使用中必然遇到的发热降频，也没有测量功耗。

## 07. 结论

- **别盲目迷信移动端 GPU。** 只要线程数对齐物理性能核，手机 CPU 跑小参数模型完全可以比 GPU 更快。
- **盯紧 FFN 矩阵乘法。** 它是绝对的耗时大头，算子优化和量化策略都应该优先往这里使劲。
- **纯 CPU 上的图级并行是划算的，但跨 CPU + GPU 协同还需要跨过同步开销这道坎。**
- **工具链依然是卡脖子的一环。** 移动端急需更稳定、低开销的异构推理 Profiling 工具。

*Haolin Zhang, Jeff Huang. "Challenging GPU Dominance: When CPUs Outperform for On-Device LLM Inference." arXiv:2505.06461, 2025.*