---
title: On-Device LLM Inference on iPhone
tagline: "On mobile, CPUs sometimes beat GPUs at running LLMs. Here is what happened when we rescheduled the computation graph across both."
summary: "Investigating where llama.cpp actually spends its time on an iPhone 15 Pro. On a 1B-parameter model, two CPU threads outperformed the Metal GPU. After profiling traced the bottleneck to matrix multiplications, we built and tested a topological graph scheduler that runs independent operators concurrently across CPU and GPU."
kind: research
order: 3
year: 2024–2025
tags: [llama.cpp, iOS, Efficient Inference, Heterogeneous Computing]
stats:
  - { value: "17.0", label: "tokens/s, 2 CPU threads, F16" }
  - { value: "12.8", label: "tokens/s, GPU, same model" }
  - { value: "87.6%", label: "of prefill time spent in matmul" }
  - { value: "25", label: "citations" }
facts:
  - { label: Paper, value: "Challenging GPU Dominance: When CPUs Outperform for On-Device LLM Inference. arXiv:2505.06461, May 2025." }
  - { label: Authors, value: "Haolin Zhang, Jeff Huang (Texas A&M University)" }
  - { label: Device, value: "iPhone 15 Pro: A17 Pro, 2 performance + 4 efficiency cores, 8 GB RAM, iOS 18.2.1" }
  - { label: Engine, value: "llama.cpp (commit 8648c52), Metal backend for GPU" }
  - { label: Models, value: "Qwen2-0.5B / 1.5B, Llama-3.2-1B / 3B / 8B, Mistral-7B; F16, Q8, Q4 precisions" }
links:
  - { label: arXiv 2505.06461, url: "https://arxiv.org/abs/2505.06461" }
  - { label: Full computation graphs on GitHub, url: "https://github.com/Chrisz236/llama.cpp_tech_report/tree/main/graphs" }
---

## 01. The Question

The standard assumption in on-device AI is straightforward: GPUs are built for parallelism, so they must be the fastest way to run language models. Meanwhile, small language models like Llama 3.2, Qwen2, and Phi are now small enough to run on a phone, which cuts cloud costs, latency, and privacy risks. Choosing the right compute backend on a phone is no longer a theoretical question; it is a practical engineering decision.

We decided to measure it directly. Running six models through llama.cpp on an iPhone 15 Pro, we benchmarked Apple's Metal GPU against 1 to 6 CPU threads. It turns out the GPU-first assumption does not always hold.

## 02. Experimental Setup

Every configuration ran on the physical device. We measured generation throughput in tokens per second (averaged across five runs) using a fixed 7-token prompt (`"The meaning of life is"`).

| Component | Configuration |
| --- | --- |
| **Device** | iPhone 15 Pro, A17 Pro (ARM v8.6-A), 2 performance + 4 efficiency cores, 8 GB RAM |
| **Engine** | llama.cpp, built from commit `8648c52` |
| **Models** | Qwen2-0.5B, Llama-3.2-1B, Qwen2-1.5B, Llama-3.2-3B, Mistral-7B-v0.1, Llama-3.2-8B |
| **Precisions** | F16, 8-bit quantization (Q8), 4-bit quantization (Q4) |
| **Backends** | Metal GPU (default), or CPU-only with 1 to 6 threads |
| **Cooling** | Phone kept in an ice-cooled environment throughout testing to prevent thermal throttling |

## 03. Where the CPU Wins

Running Llama-3.2-1B in F16, two CPU threads reached **17.0** tokens/s while the GPU managed **12.8**. That is a 1.33x lead for the CPU, in the setup where most developers would default to the GPU.

<figure class="chart"><svg viewBox="0 0 760 400" role="img" aria-label="Tokens per second for Llama-3.2-1B across backends"><line class="grid" x1="60" x2="700" y1="330.0" y2="330.0" /><text class="axis" x="48" y="334.0" text-anchor="end">10</text><line class="grid" x1="60" x2="700" y1="270.0" y2="270.0" /><text class="axis" x="48" y="274.0" text-anchor="end">15</text><line class="grid" x1="60" x2="700" y1="210.0" y2="210.0" /><text class="axis" x="48" y="214.0" text-anchor="end">20</text><line class="grid" x1="60" x2="700" y1="150.0" y2="150.0" /><text class="axis" x="48" y="154.0" text-anchor="end">25</text><line class="grid" x1="60" x2="700" y1="90.0" y2="90.0" /><text class="axis" x="48" y="94.0" text-anchor="end">30</text><line class="grid" x1="60" x2="700" y1="30.0" y2="30.0" /><text class="axis" x="48" y="34.0" text-anchor="end">35</text><line class="split" x1="113.3" x2="113.3" y1="30" y2="330" /><text class="axis" x="60.0" y="352" text-anchor="middle">GPU</text><text class="axis" x="166.7" y="352" text-anchor="middle">1</text><text class="axis" x="273.3" y="352" text-anchor="middle">2</text><text class="axis" x="380.0" y="352" text-anchor="middle">3</text><text class="axis" x="486.7" y="352" text-anchor="middle">4</text><text class="axis" x="593.3" y="352" text-anchor="middle">5</text><text class="axis" x="700.0" y="352" text-anchor="middle">6</text><text class="axis dim" x="60.0" y="372" text-anchor="middle">Metal</text><text class="axis dim" x="433.3" y="372" text-anchor="middle">CPU Threads</text><text class="axis dim" x="60" y="18">tokens / s</text><polyline class="s q4" points="166.7,218.4 273.3,94.8 380.0,70.8 486.7,64.8 593.3,86.4 700.0,130.8" /><circle class="p q4 gpu" cx="60.0" cy="48.0" r="4" /><circle class="p q4" cx="166.7" cy="218.4" r="3" /><circle class="p q4" cx="273.3" cy="94.8" r="3" /><circle class="p q4" cx="380.0" cy="70.8" r="3" /><circle class="p q4" cx="486.7" cy="64.8" r="3" /><circle class="p q4" cx="593.3" cy="86.4" r="3" /><circle class="p q4" cx="700.0" cy="130.8" r="3" /><text class="name q4" x="708" y="134.8">Q4</text><text class="val q4" x="72.0" y="52.0" text-anchor="start">33.5</text><polyline class="s q8" points="166.7,182.4 273.3,114.0 380.0,120.0 486.7,129.6 593.3,166.8 700.0,190.8" /><circle class="p q8 gpu" cx="60.0" cy="175.2" r="4" /><circle class="p q8" cx="166.7" cy="182.4" r="3" /><circle class="p q8" cx="273.3" cy="114.0" r="3" /><circle class="p q8" cx="380.0" cy="120.0" r="3" /><circle class="p q8" cx="486.7" cy="129.6" r="3" /><circle class="p q8" cx="593.3" cy="166.8" r="3" /><circle class="p q8" cx="700.0" cy="190.8" r="3" /><text class="name q8" x="708" y="194.8">Q8</text><text class="val q8" x="72.0" y="179.2" text-anchor="start">22.9</text><polyline class="s f16" points="166.7,306.0 273.3,246.0 380.0,247.2 486.7,252.0 593.3,277.2 700.0,309.6" /><circle class="p f16 gpu" cx="60.0" cy="296.4" r="4" /><circle class="p f16" cx="166.7" cy="306.0" r="3" /><circle class="p f16" cx="273.3" cy="246.0" r="3" /><circle class="p f16" cx="380.0" cy="247.2" r="3" /><circle class="p f16" cx="486.7" cy="252.0" r="3" /><circle class="p f16" cx="593.3" cy="277.2" r="3" /><circle class="p f16" cx="700.0" cy="309.6" r="3" /><text class="name f16" x="708" y="313.6">F16</text><text class="val f16" x="72.0" y="300.4" text-anchor="start">12.8</text><text class="val f16 hi" x="273.3" y="235.0" text-anchor="middle">17.0</text><text class="val q4" x="486.7" y="54.8" text-anchor="middle">32.1</text><text class="val q8" x="273.3" y="133.0" text-anchor="middle">28.0</text></svg><figcaption>Llama-3.2-1B on iPhone 15 Pro, replotted from paper data. In F16, the CPU peaks at 17.0 tokens/s with two threads versus 12.8 on the GPU; in Q4, the GPU holds a slight edge (33.5 vs. 32.1).</figcaption></figure>

Across all six models, three patterns stood out:

- **Smaller models favor the CPU.** On Qwen2-0.5B in Q4, two CPU threads reached 49.4 tokens/s compared to 37.6 on the GPU, which is 1.31x faster. Once models cross roughly 1.5B parameters, the GPU generally takes the lead in throughput.
- **CPU scaling peaks early.** Throughput jumps sharply at two threads, which matches the A17 Pro's two performance cores, and peaks between two and four threads. Pushing beyond that hurts performance; six threads often ran slower than a single thread.
- **Quantization pays off consistently.** Dropping from F16 to Q4 boosts throughput by roughly 1.5x to 2.5x across every model that fits in memory under both precisions.

The largest models ran into hardware limits. At 7B and 8B parameters, F16 and Q8 weights exceeded the phone's 8 GB memory budget and failed during `mmap`. And when running on just one or two CPU threads, those larger models couldn't fill a 128-token context window within a minute.

<figure class="plate "><div class="cols-3"><img src="/media/on-device-llm/perf-qwen2-0.5b.png" alt="Qwen2-0.5B" /><img src="/media/on-device-llm/perf-llama-3.2-1b.png" alt="Llama-3.2-1B" /><img src="/media/on-device-llm/perf-qwen2-1.5b.png" alt="Qwen2-1.5B" /><img src="/media/on-device-llm/perf-llama-3.2-3b.png" alt="Llama-3.2-3B" /><img src="/media/on-device-llm/perf-mistral-7b-v0.1.png" alt="Mistral-7B-v0.1" /><img src="/media/on-device-llm/perf-llama-3.2-8b.png" alt="Llama-3.2-8B" /></div><figcaption>All six models across GPU and 1 to 6 CPU threads, showing every precision level that fit in memory.</figcaption></figure>

## 04. Where the Time Goes

To see what was driving these numbers, we profiled Llama-3.2-1B (F16, CPU) operator by operator. Matrix multiplication (`GGML_OP_MUL_MAT`) accounted for **87.6%** of execution time during prefill and **76.2%** during decode. Everything else (the attention kernel, RoPE, element-wise ops) took a few percent each.

<figure class="plate "><div class="cols-2"><img src="/media/on-device-llm/ops-prefill.png" alt="Operator breakdown during prefill" /><img src="/media/on-device-llm/ops-decode.png" alt="Operator breakdown during decode" /></div><figcaption>Share of execution time by operator during prefill (left) and decode (right).</figcaption></figure>

Every decoder layer runs seven matrix multiplications: four in self-attention (query, key, value, and output projections) and three in the feed-forward network (up, gate, and down). The FFN multiplications are the heaviest because their hidden dimension is much wider than the model's embedding dimension. Timing individual tensors during decode also revealed why the GPU lagged: it spent longer on these exact multiplications than 1 to 5 CPU threads, and was ahead of only the 6-thread configuration on most of them.

<figure class="plate "><img src="/media/on-device-llm/matmul-decode.png" alt="Average time per matrix multiplication during decode" /><figcaption>Average execution time for each of the seven matrix multiplications during decode, grouped by backend.</figcaption></figure>

## 05. Rescheduling the Computation Graph

By default, llama.cpp represents a model as a computation graph and evaluates it node by node. Even when a single operator uses multiple threads internally, execution from one operator to the next inside a Transformer block remains strictly serial.

<figure class="plate "><img src="/media/on-device-llm/serial-execution.png" alt="Serial node execution inside a Transformer block" /><figcaption>Default execution order in llama.cpp: every node waits for the previous one to finish.</figcaption></figure>

Yet several of those matrix multiplications don't depend on one another at all. Q, K, and V projections read from the same normalized input; so do the gate and up projections in the FFN. We modified the scheduler to analyze the graph, identify independent operators, and dispatch them concurrently in topological order across available backends. Where tensor-level parallelism splits a single matrix multiplication across threads, this adds graph-level parallelism: running multiple independent multiplications at the same time.

<figure class="plate small"><img src="/media/on-device-llm/graph-simplified.png" alt="Simplified decoder block computation graph" /><figcaption>Simplified decoder block. Matrix multiplications that share a color have no data dependencies on each other.</figcaption></figure>

We built the scheduler in three steps:

| Version | Change | Throughput |
| --- | --- | --- |
| **Baseline** | Default serial execution | 11.5 tokens/s |
| **V1** | Graph-level parallelism: Q, K, and V dispatched concurrently | ~13 tokens/s |
| **V2** | V1 + intra-operator tensor-level parallelism | ~15 tokens/s |
| **V3** | V2 + splitting concurrent branches across CPU and GPU | ~6 tokens/s |

<figure class="plate "><div class="cols-2"><img src="/media/on-device-llm/sched-baseline-v1.png" alt="Baseline to V1" /><img src="/media/on-device-llm/sched-v2-v3.png" alt="V2 to V3" /></div><figcaption>Left: Baseline to V1, turning serial Q/K/V evaluation into parallel dispatch. Right: V2 to V3, offloading one branch to the GPU drops throughput to ~6 tokens/s.</figcaption></figure>

We expected the heterogeneous V3 build to be the fastest. Instead, it was the slowest by a wide margin. Three factors likely explain the drop:

- **Buffer synchronization overhead.** Apple silicon uses unified memory, but runtime buffer allocation and Metal synchronization still carry a noticeable cost on small, single-token decode batches.
- **Cross-backend contention.** Dispatching Metal kernels while CPU worker threads are spinning leaves both sides idle part of the time.
- **Kernel launch overhead on small matrices.** When matrices are small, the fixed cost of launching a GPU kernel can easily outweigh the compute time saved.

## 06. Limitations

The main limitation, which the paper states, was the lack of low-level profiling on iOS. Hardware performance counters couldn't be cleanly attributed back to individual functions, and Apple's Metal Debugger repeatedly crashed when trying to pull large inference traces from the phone to a Mac.

These measurements also come from a single device and won't automatically generalize to Snapdragon or Google Tensor chips with different cache hierarchies, memory bandwidth, and GPU architectures. Finally, the ice-cooled setup eliminated thermal throttling that real apps inevitably face, and we did not measure power draw.

## 07. Takeaways

- **With the right thread count, mobile CPUs can beat GPUs on small models.** Matching thread count to performance cores matters more than using every core.
- **FFN matrix multiplications dominate runtime.** That is where kernel and quantization optimizations pay off most.
- **Graph-level parallelism works on the CPU,** but extending it across CPU + GPU requires overcoming steep synchronization costs first.
- **Mobile AI needs better profiling tools.** Deeper systems work on iOS is currently limited by visibility into the hardware.

*Haolin Zhang, Jeff Huang. "Challenging GPU Dominance: When CPUs Outperform for On-Device LLM Inference." arXiv:2505.06461, 2025.*