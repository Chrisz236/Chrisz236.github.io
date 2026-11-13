---
title: TraceScope
tagline: "Letting agents investigate phishing sites: separating clicking from judging, and leaving a trail humans can audit."
summary: "A decoupled pipeline for interactive phishing URL triage. A sandboxed Operator Agent drives a full GUI browser past interactive gates and freezes the session into an immutable evidence bundle. A separate Adjudicator Agent queries that bundle on demand, evaluates a MITRE ATT&CK checklist one item at a time, and writes an incident report analysts can verify."
kind: research
order: 2
year: "2026"
tags: [LLM Agent, Browser Automation, MCP, Security, Human-in-the-Loop]
stats:
  - { value: "0.94", label: "precision on 708 live URLs" }
  - { value: "0.78", label: "recall vs. 0.25 for the best baseline" }
  - { value: "$0.24", label: "median cost per URL" }
  - { value: "14-day", label: "pilot with email security analysts" }
facts:
  - { label: Paper, value: "TraceScope: Interactive URL Triage via Decoupled Checklist Adjudication. arXiv:2604.21840, April 2026." }
  - { label: Authors, value: "Haolin Zhang, William Reber, Yuxuan Zhang, Guofei Gu, Jeff Huang (Texas A&M University)" }
  - { label: Agents, value: "TracePilot (Operator) and TraceSleuth (Adjudicator), plus an Email Preprocessor and Report Writer" }
  - { label: Stack, value: "Sandboxed desktop browser in containers, GUI Agent, HAR & screen recording, Model Context Protocol tools, MITRE ATT&CK checklist" }
  - { label: Baselines, value: "PhishIntention, Phishpedia, PhishVLM" }
links:
  - { label: arXiv 2604.21840, url: "https://arxiv.org/abs/2604.21840" }
---

## 01. The Problem: Pages Built to Evade Scanners

Most phishing URL classifiers reach a verdict from a single static artifact: either the landing page's raw HTML or a single screenshot. Attackers now build pages specifically to exploit that assumption. They hide the real payload behind interactive gates like checkboxes, sliders, or arithmetic puzzles; delay rendering or serve benign decoys unless the visitor looks like a real target; strip out the brand logos that visual detectors look for; or host the scam directly on legitimate infrastructure like Google Forms.

<figure class="plate small"><img src="/media/tracescope/gate-arithmetic.png" alt="A phishing page hidden behind an arithmetic CAPTCHA" /><figcaption>A phishing page hidden behind an arithmetic gate. Static classifiers only ever see the challenge screen (a), which contains nothing malicious. TraceScope reads the prompt, computes 15, and types it in to expose the form behind it (b).</figcaption></figure>

There is also a quieter failure mode that rarely shows up in offline benchmarks. During our live deployment, 18 out of 71 active URLs returned HTTP 403 or 500 errors to standard headless Selenium while loading normally in a regular desktop browser. To a conventional crawler, those sites look dead. In reality, they are just hiding.

That turns URL triage into interactive forensics: an analyst has to actually click through the page, compare what changes before and after, and watch where submitted data goes. Handing that job to an autonomous agent introduces its own problems: clicking around mutates page state, navigation can get trapped in loops, and an online agent is constantly exposed to whatever untrusted content the page serves.

## 02. The Design: Separating Clicking from Judging

TraceScope splits the workflow across distinct roles that never share a live browser session.

<figure class="plate "><img src="/media/tracescope/pipeline.png" alt="The TraceScope pipeline" /><figcaption>The end-to-end pipeline. The Email Preprocessor identifies the link the email wants the user to click; TracePilot drives a sandboxed browser and records everything; TraceSleuth works strictly off that frozen recording, verifying one checklist item at a time.</figcaption></figure>

### Email Preprocessor: Finding the Link Without Touching It

Before anything touches the network, the raw email body is sanitized so it cannot fire external requests, then rendered and screenshotted. A vision-language model inspects the screenshot alongside the extracted HTML link list to pick out the primary call-to-action: the prominent button in the center of the message, not the unsubscribe link in the footer. The email text is passed downstream as context so the Operator knows what a real recipient was told to expect.

### TracePilot: The Operator

TracePilot is an LLM-driven GUI agent playing the role of the victim. It receives the email context, a syntactically valid but worthless synthetic identity, and a short set of rules: interact like a normal user, fill forms exclusively from the synthetic profile, never upload local files, and never let the browser launch external applications.

It runs a full desktop browser inside a container rather than headless mode, which gets past a large class of anti-bot fingerprinting. Every URL runs in an isolated child process watched by an OS-level watchdog that kills the entire process group on timeout, guaranteeing a clean state for every run.

TracePilot never judges whether a site is malicious. Its sole job is to trigger the page and produce an **immutable evidence bundle** captured by independent background services:

- **Visual layer**: An `ffmpeg` video recorded straight from the X11 display buffer, capturing native browser dialogs and redirects alike.
- **Network layer**: A full HAR archive with complete request/response headers and payloads.
- **Cognitive trace**: A step-by-step log of what the agent did and why, paired with screenshots annotated with exact click coordinates and keystrokes.

### TraceSleuth: The Adjudicator

TraceSleuth never connects to the target website. It operates strictly on the frozen evidence bundle through three read-only Model Context Protocol (MCP) tools: querying HTTP traffic around a timestamp, inspecting rendered video frames at a timestamp, and reading saved HTML or JavaScript source.

Instead of asking for a holistic verdict, we prompt TraceSleuth to evaluate **one MITRE ATT&CK technique at a time**. For each technique, it must return a status (Confirmed, Suspicious, or Not Observed), a confidence level, and a justification citing specific evidence IDs. No citation, no claim. Three presets trade off cost against investigative depth:

| Preset | Techniques | Coverage |
| --- | --- | --- |
| **Minimal** | 7 | High-signal phishing behaviors: spearphishing links, GUI input capture, exfiltration, obfuscation, drive-by compromise |
| **Standard** | 12 | Adds credential harvesting and delivery mechanics: JavaScript execution, web protocols, web services, valid accounts |
| **Comprehensive** | 14 | Adds password spraying and session cookie theft |

Two engineering details make this work in practice. First, a middleware layer called TraceView aligns video frames and network events onto a single clock: when the adjudicator asks about a specific second, it gets the visual frame alongside every HTTP request within ±0.5 seconds, preventing it from confusing a login modal with unrelated background telemetry. Second, evaluating techniques independently means conflicting signals don't get averaged into a single score. A visually authentic Microsoft login prompt hosted on a legitimate, compromised domain is recorded as exactly those two facts.

## 03. Reports Written for Human Analysts

The final stage compiles the item-by-item findings into an incident response report. It leads with the verdict, confidence, and core rationale, followed by extracted Indicators of Compromise (IOCs) and prioritized remediation steps; the evidence cross-reference table and full ATT&CK mapping sit in the appendix.

<figure class="plate "><img src="/media/tracescope/report.png" alt="An incident report generated by TraceScope" /><figcaption>A condensed report for a phishing page hosted on a website builder. The verdict sits up top, followed by extracted IOCs (including the endpoint receiving stolen credentials) and remediation steps.</figcaption></figure>

Because every claim links back to a recorded artifact, an analyst can audit the agent's reasoning without ever visiting the live site, which may already be taken down by the time the ticket is reviewed. And if new threat intelligence surfaces later, the same evidence bundle can be re-evaluated offline.

## 04. Results on Live URLs

We evaluated on live URLs in the wild rather than static archival benchmarks: phishing samples came from freshly "online and verified" PhishTank submissions, while benign samples came from long-tail internal pages crawled within Tranco domains. A coordinator pulled a new URL every five minutes and waited until all four systems scored the same live instance before moving on. Baselines received the URL, landing-page HTML, and a headless screenshot.

Out of 1,000 scheduled runs, 236 were excluded because the reported page had already gone offline or been replaced, and 56 were dropped because the headless screenshot caught only a loading spinner (which would have penalized the baselines unfairly). That left **708 live URLs: 241 phishing and 467 benign**.

| Method | Precision | Recall | F1 |
| --- | --- | --- | --- |
| **TraceScope** | **0.94** | **0.78** | **0.85** |
| PhishVLM | 0.76 | 0.25 | 0.38 |
| Phishpedia | 0.77 | 0.18 | 0.29 |
| PhishIntention | 0.72 | 0.10 | 0.17 |

The gap comes overwhelmingly from recall: interactive forensics surfaces intent that simply isn't present in a landing-page snapshot.

### What the Baselines Missed

A security analyst categorized a subset of the phishing URLs into five structural buckets:

| Category | Count | PhishIntention | Phishpedia | PhishVLM | TraceScope |
| --- | --- | --- | --- | --- | --- |
| **Brand Impersonation** | 76 | 5.3% | 30.3% | 31.6% | **73.7%** |
| **Logo-less / Generic Templates** | 16 | 0.0% | 0.0% | 12.5% | **56.3%** |
| **Non-Credential Theft** (crypto wallets, PII) | 12 | 0.0% | 8.3% | 8.3% | **100.0%** |
| **Interactive Gates** | 12 | 0.0% | 16.7% | 8.3% | 16.7% |
| **Progressive Disclosure** | 2 | 0.0% | 0.0% | 0.0% | **50.0%** |

<figure class="plate "><div class="cols-2"><img src="/media/tracescope/case-logoless.png" alt="Logo-less credential harvesting page" /><img src="/media/tracescope/case-crypto.png" alt="Crypto wallet connection prompt" /></div><figcaption>Left: A logo-less credential form targeting Korean users, with urgent text but no brand logos to match against. Right: A fake exchange asking visitors to import their wallet via seed phrase or private key, with no traditional username/password fields on the page.</figcaption></figure>

On the logo-less page, the adjudicator built its case on runtime behavior: obfuscated JavaScript pulled from an external storage bucket and no references to legitimate institutional assets. On the crypto page, the verdict rested on the logged "Connect Wallet" prompt combined with a hosting domain carrying no reputation as an exchange.

<figure class="plate "><img src="/media/tracescope/case-chat.png" alt="Conversational phishing over a support chat widget" /><figcaption>Progressive disclosure. A support chat greets the visitor (a), builds rapport with scripted replies (b), and only asks for a national ID number several turns later (c). A static snapshot only ever sees the first screen.</figcaption></figure>

## 05. Where It Fails

Interactive gates were the hardest category for every system, and TraceScope only matched the best baseline here. Failures fell into two buckets.

The first is model error inside the Operator. On one low-contrast CAPTCHA, the agent misread a minus sign as a plus sign and typed `6` instead of `4`; on another prompt asking for `7 + 7`, it literally typed `"77"`. The mechanics to interact with the gate worked. The bottleneck was getting the vision model to reliably solve the puzzle rather than transcribe the characters.

<figure class="plate "><div class="cols-2"><img src="/media/tracescope/captcha-fail-symbol.png" alt="Agent misreading an arithmetic operator" /><img src="/media/tracescope/captcha-fail-literal.png" alt="Agent transcribing digits literally" /></div><figcaption>Two Operator failures: misreading an arithmetic sign (left) and concatenating digits instead of adding them (right).</figcaption></figure>

The second is deliberate blocking by the server. Some pages simply serve a fresh challenge immediately after the previous one is solved, trapping any automated visitor in an infinite loop.

<figure class="plate "><img src="/media/tracescope/challenge-loop.png" alt="Infinite verification loop" /><figcaption>In (a) through (d), the agent accurately drags the key into the lock; in (e), the server immediately presents a new challenge.</figcaption></figure>

We also know of one fingerprint leak on our own side: running the desktop browser inside a container exposes a software WebGL renderer string, which distinguishes it from consumer GPU hardware. Moving the sandbox into a full VM with normalized hardware fingerprints is next on the roadmap.

## 06. Cost

The Operator runs on Claude Sonnet 4.5 with a hard 60-second ceiling, keeping its cost flat at roughly $0.20 per URL. The Adjudicator runs on Grok 4.1 Fast, so its cost scales with how much evidence it needs to inspect: a median of $0.04, rising to roughly $1.53 at the 99th percentile on pages with challenge loops or heavy script obfuscation.

<figure class="plate small"><img src="/media/tracescope/cost-quantiles.png" alt="Adjudicator cost per URL on a log scale" /><figcaption>Adjudicator cost distribution per URL (log scale), excluding the flat Operator cost.</figcaption></figure>

Combined, **the median cost per URL is $0.24**. Compared to two minutes of manual review by a security analyst making $40/hour (roughly $1.33), TraceScope is about 5.5× cheaper at the median. It is built for triage queues (user-reported emails and borderline URLs flagged by lightweight filters), not synchronous inline blocking on every click.

## 07. 14-Day Pilot with Security Analysts

From January 20 to February 3, senior email security analysts forwarded suspicious URLs from their daily queues along with a one-line note on why each looked suspicious. They sent 111 URLs in total; 40 were already dead by the time our runner reached them, leaving **71 live URLs: 46 phishing and 25 benign**. Notably, 18 of those 71 blocked the baselines' headless crawlers outright while loading normally for humans and TraceScope.

| Method | Precision (53 Accessible) | Recall | F1 | Precision (All 71) | Recall | F1 |
| --- | --- | --- | --- | --- | --- | --- |
| **TraceScope** | **1.00** | **0.68** | **0.81** | **0.94** | **0.65** | **0.77** |
| PhishIntention | 1.00 | 0.15 | 0.26 | 0.45 | 0.11 | 0.18 |
| Phishpedia | 1.00 | 0.09 | 0.16 | 0.33 | 0.07 | 0.11 |
| PhishVLM | 0.80 | 0.12 | 0.21 | 0.36 | 0.09 | 0.14 |

Even when restricted to the 53 URLs that every tool could open, the static baselines caught only 9% to 15% of the phishing pages. Across the full set of 71, where failing to load a live threat counts as a miss, their precision fell along with recall.

*Haolin Zhang, William Reber, Yuxuan Zhang, Guofei Gu, Jeff Huang. "TraceScope: Interactive URL Triage via Decoupled Checklist Adjudication." arXiv:2604.21840, 2026.*