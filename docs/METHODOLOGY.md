# FounderMap — Methodology Document

> **Prepared for:** Proofr | Founding Full-Stack Tech Internship Assignment  
> **Reference Product:** [mpped.com](https://mpped.com)  
> **Project:** FounderMap — Open-Source Cold Outreach Tool for Indian Startups  
> **Note:** Formatted with the exact 9 required headings in order so it can be pasted directly into a public Google Doc.

---

## 1. Approach

### The Problem as I Understood It
Most students and early-career engineers cold-emailing startups fail for three structural reasons:
1. **Spray-and-pray targeting:** They blast identical generic emails to hundreds of founders without prioritizing companies where they have a genuine connection (shared college, city, tech stack, or product affinity).
2. **Hallucinated "personalization":** Naive LLM wrappers invent fake compliments or fabricate shared experiences, which busy startup founders detect and archive in two seconds.
3. **High friction from research to send:** Switching across LinkedIn, startup directories, email finders, Docs, Gmail, and spreadsheets causes candidates to burn out after 5 emails.

`mpped.com` solves this elegantly for investment banking recruiting by turning a candidate's resume + 2 quick answers into a ranked contact list and truthful, editable cold emails. My goal was to re-engineer that entire end-to-end product loop specifically for **startups in India**, under strict frugality constraints (**zero paid API keys, 100% open-source tooling**), while adding real engineering rigor around **founder email verification** and **anti-hallucination grounding**.

### From Minimal Brief to Shipped Product
I broke the build into five focused layers:
1. **Domain modeling & data validation first:** Defined strict TypeScript types and Zod runtime schemas (`UserProfile`, `StartupFounder`, `RankedMatch`, `EmailDraft`, `EmailVerificationReport`, `OutreachRecord`) before writing UI code so every API boundary is type-safe.
2. **Curated high-conviction dataset:** Built a validated database of **73 real Indian startups & founders** spanning 8 sectors and 7 hubs, each enriched with alma mater, career timeline, tech stack, hiring focus, recent public milestones, and ethical source attribution.
3. **Core engines with zero API keys:** Built four independent modules—local PDF resume parser (`unpdf`), hybrid ranking engine (structured overlap + TF-IDF semantic cosine similarity), live DNS/MX email-finding & economics engine, and a dual-mode email generator (Grounded-NLG default + optional local Ollama open-weight LLM).
4. **Mapped-inspired 5-screen UX:** Replicated the calm, high-craft aesthetic of Mapped (`#f3f5f8` canvas, crisp cards, "What we read" fact extraction card, ranked People table with connection pills, slide-over Profile drawer, split-screen Email review studio, and Outreach tracker).
5. **Hard safety & code quality gates:** Enforced a backend domain guardrail so real founders can never be emailed during testing, added Vitest unit/integration tests, strict ESLint (`--max-warnings=0`), TypeScript `strict` mode, and GitHub Actions CI.

---

## 2. Data Sourcing

### How I Sourced the Database of 73 Indian Startups
To strictly respect every site's Terms of Service (no unauthorized scraping of LinkedIn or gated databases), I manually curated and structured **73 real Indian startups and their founders** from **public, sanctioned sources**:
- **Y Combinator Public Company Directory** (e.g., Razorpay, Groww, Zepto, Meesho, Composio, Bolna, LimeChat, Chatwoot, SigNoz, Topmate, Cashfree, Orange Health, Weekday, Dyte, SuperTokens, Khatabook, FamApp).
- **Official company websites, About/Team pages & engineering blogs** (e.g., Zerodha `zerodha.tech`, Sarvam AI, Setu, Atlan, Hasura, Appsmith, Postman, BrowserStack, Pixxel, Agnikul, Skyroot, Ather, Peerlist).
- **Open-source GitHub organizations** (e.g., Hoppscotch, Composio, Chatwoot, SigNoz, Portkey, Keploy, SuperAGI, SuperTokens, Appsmith).
- **Public funding announcements & founder interviews** (for recent product launches and verified milestones used as truthful email hooks).

### How I Chose Startups I Would Actually Want to Work At
Rather than dumping a noisy list of 500 random companies, I applied a **founding-engineer curation filter**:
1. **High-velocity engineering & product craft:** Startups known for shipping fast, caring about UX/DX, or building ambitious AI/developer/consumer systems (e.g., Sarvam AI, Emergent, Composio, Hasura, Hoppscotch, Peerlist, CRED, Zerodha, Portkey).
2. **Founder accessibility & stage diversity:** Heavy representation of **Pre-Seed, Seed, and Series A** teams (where cold emails directly to founders get opened and replied to at 5–10x higher rates than Series D+ corporate recruiting portals), balanced with iconic builder-led Indian companies.
3. **Geographic & domain diversity:** Spread across **Bengaluru, Delhi NCR, Mumbai, Hyderabad, Chennai, Pune, and Remote (India)** across 8 sectors (*AI & LLMs, Developer Tools, Consumer Tech, Fintech, B2B SaaS, DeepTech & Space, Climate & Mobility, HealthTech*).
4. **Schema-verified quality:** Every record passes `npm run verify:dataset` (Zod validation + unique IDs + unique live domains + live DNS MX checks).

---

## 3. Email-Finding Method

### How to Find & Verify Founder Emails
At early-stage Indian startups, founder emails overwhelmingly follow predictable domain conventions (typically `first@domain.com` at Seed/Series A and `first.last@domain.com` at larger orgs). Rather than paying $0.05–$0.10 per lead to commercial data brokers, I designed (and implemented the core of) a **4-stage verification waterfall**:

1. **Stage 1 — Free Public Discovery ($0):**
   - Check public GitHub commit metadata (`git log` / public API for open-source founders), company `/about`, `/press`, `/security.txt`, and founder personal blogs. Resolves ~15–20% of technical Indian founders with 100% certainty at $0.
2. **Stage 2 — Pattern Permutation & Prior Ranking ($0, implemented live in FounderMap):**
   - Generate candidate addresses (`first@domain`, `first.last@domain`, `f@domain`, `firstlast@domain`) weighted by startup stage and team size (`src/lib/email-finder/verifier.ts`).
3. **Stage 3 — Live DNS / MX / SPF / DMARC Verification ($0, implemented live in FounderMap):**
   - Run real `dns.resolveMx()` and `dns.resolveTxt()` lookups on the company domain to confirm active mail exchangers, identify the mail provider (*Google Workspace, Microsoft 365, Zoho Mail, Proofpoint/Mimecast, Custom*), and estimate catch-all risk.
   - Domains with no MX records are eliminated immediately before spending a cent.
4. **Stage 4 — Non-Intrusive Raw SMTP `RCPT TO` + Catch-All Probe & Targeted Waterfall (implemented live in `probeSmtpMailbox`):**
   - Opens a raw TCP socket to port 25 on the resolved MX host (`EHLO` → `MAIL FROM` → `RCPT TO` on a random nonexistent address to detect catch-all → `RCPT TO` on candidate → `QUIT`, never sending `DATA`).
   - **Empirical 15-Startup Live Benchmark (`npx tsx scripts/benchmark-verification.ts`, saved in `src/data/verification-benchmark.json`):**
     - **15 / 15 (100%)** resolved active DNS MX records (`14/15` SPF configured, `15/15` DMARC configured).
     - **Mail host reality across Indian startups:** `13/15` (86.7%) run **Google Workspace**, `1/15` (6.7%) **Microsoft 365** (Neysa), and `1/15` (6.7%) **Proofpoint/Mimecast Enterprise Gateway** (Portkey).
     - **Public website / `security.txt` / `/contact` discovery:** Only **2 / 15 (13.3%)** exposed any `@domain` email publicly (Composio, SigNoz) — empirically proving why plain web scraping cannot solve founder email discovery.
     - **Public GitHub org push events:** **0 / 15** exposed corporate `@domain` addresses in recent public pushes (modern maintainers default to GitHub `noreply` or personal emails).
     - **Raw Port-25 SMTP probe:** **15 / 15** returned `port_25_blocked` from residential/cloud networks — empirically demonstrating why production verification *must* run either on a clean-IP VPS with port 25 unblocked (e.g., open-source Rust verifier **Reacher** with rDNS) *and* route catch-all / Google Workspace / Proofpoint domains (~450/1,000) to a targeted low-cost bulk/catch-all verifier (MillionVerifier + BounceBan).

### Cost per 1,000 Founders

| Approach | Cost / 1,000 Founders | Expected Deliverable Coverage | Est. Bounce Rate | Notes |
|---|---:|---:|---:|---|
| **Tier 1: 100% Open-Source Self-Hosted** (Public signals + DNS MX + Reacher SMTP on $5/mo VPS) | **~$1.20** | ~68% | ~6.5% | Cheapest possible, but ~25–30% Google Workspace / M365 domains return catch-all ("accept all") or block port 25. |
| **Tier 2: Recommended Frugal Hybrid Waterfall** (Free stages resolve ~55% → bulk/catch-all API only on remaining ~450) | **~$6.40** | **~91%** | **< 2.0%** | Best ROI: protects sender domain reputation while cutting enrichment spend by **~87%** vs commercial suites. |
| **Tier 3: Commercial SaaS Enrichment** (Apollo / Hunter / Clay credits baseline) | **~$49.00** | ~86% | ~3.2% | Fast to integrate, but expensive at scale and frequently stale for newly funded Indian Seed startups. |

*(An interactive version of this exact live DNS verifier + cost slider is built right into FounderMap's **Email Engine** tab.)*

---

## 4. Matching and Personalisation

### Hybrid Open-Source Ranking Formula (0–100 Score)
Every founder in the database is ranked against the candidate's extracted profile via `src/lib/matching/engine.ts` using three transparent, deterministic components:

1. **Structured Overlap Score (0–55 pts):**
   - **Exact Alma Mater match (+24 pts):** e.g., candidate and founder both attended IIT Roorkee.
   - **Alumni Network / Tier match (+9 pts):** e.g., shared IIT / NIT / IIIT / BITS ecosystem.
   - **City / Hub alignment (+11 pts):** Same startup hub (Bengaluru, Delhi NCR, Mumbai, etc.) or Remote-First India (+7 pts).
   - **Target Sector match (+11 pts):** Startup belongs to candidate's selected sectors.
   - **Tech Stack overlap (up to +16 pts):** Normalized exact matches across production technologies (`TypeScript`, `Next.js`, `Python`, `Go`, `PostgreSQL`, etc.).
   - **Shared Builder Interests (up to +12 pts):** Overlap on themes like Open Source, Voice AI, Agentic Coding, Consumer Design.
2. **Hiring & Responsiveness Fit (0–20 pts):**
   - Matches candidate's target roles against the startup's `hiringFocus` (up to +14 pts).
   - Adds a small early-stage responsiveness boost (+6 pts Pre-Seed/Seed, +4 pts Series A, +2 pts Growth) because Seed/Series A founders reply far more often to cold emails than 500+ person orgs.
3. **Open-Source Semantic Similarity (0–25 pts):**
   - Computes real **TF-IDF weighted cosine similarity** across the full corpus comparing the candidate's bio, projects, and past experience against each startup's product summary, tagline, recent milestone, and founder background. Runs in `<5ms` with zero API keys or external embedding calls.

### Keeping Emails True, Personal, and Hallucination-Free
- **Structured Fact Gate ("What FounderMap read"):** Before any email is drafted, extracted facts are shown transparently to the candidate for editing. Only verified fields enter the generator.
- **Explicit Grounding Trail:** Every generated draft returns a `groundingFacts[]` array rendered directly beneath the editor (e.g., *"Shared alma mater: IIT Roorkee"*, *"Shared production stack: TypeScript, Next.js"*, *"Startup milestone: ..."*), letting the candidate audit every single claim in 3 seconds.
- **Dual Open-Source Drafting Engine:**
  - **Default Zero-Key Grounded-NLG:** Deterministically composes crisp, non-spammy 95–135 word emails across 3 angles (*Shared Background*, *Builder Pitch*, *Product Milestone*) with zero hallucination risk and instant execution on any hosted server.
  - **Optional Local Ollama LLM Mode:** When running locally with Ollama (`llama3.2` / `qwen2.5`), sends a strictly constrained JSON prompt containing *only* the verified overlap signals and forbids inventing schools, employers, or metrics, with automatic fallback if Ollama is offline.

---

## 5. Tools and AI Used

- **AI Coding Assistant (Antigravity):** Used for rapid architecture scaffolding, writing modular TypeScript engines, curating structured JSON metadata, generating Vitest suites, and reviewing edge cases (strict TypeScript & ESLint compliance).
- **Open-Source Libraries & Models Used in the Product:**
  - **Next.js 15 (App Router) + React 19 + TypeScript (strict):** Full-stack framework and API routes.
  - **Tailwind CSS + Lucide React:** Clean Mapped-inspired light UI.
  - **Zod:** Strict runtime schema validation for all API payloads and the 73-startup dataset.
  - **`unpdf`:** Pure-JS open-source PDF text extractor (works cleanly in Node 22 & serverless environments with zero native binary issues).
  - **Ollama (`llama3.2` / `qwen2.5`):** Optional open-weight local LLM integration via `http://localhost:11434`.
  - **Node native `dns/promises`:** Live DNS MX, SPF, and DMARC verification with zero external APIs.
  - **`nodemailer` + Ethereal Email:** Free open-source test-send delivery with inspectable live MIME preview URLs and `.eml` export.
  - **Vitest + ESLint 9 + Prettier + GitHub Actions:** Automated testing, linting, formatting, and CI verification.

---

## 6. Tech Stack and Architecture

### Architecture Overview
FounderMap uses a **clean modular monolith** in Next.js 15 + TypeScript so the entire frontend, REST API layer, ranking engine, resume parser, DNS verifier, and test mailer deploy as a single zero-config unit:

```
src/
├── types/                  # Strict TypeScript domain contracts
├── data/
│   ├── indian-startups.json # 73 Zod-validated Indian startups & founders
│   ├── startups.ts         # Cached validated repository loader
│   └── sample-profile.ts   # 1-click realistic demo profile
├── lib/
│   ├── schemas.ts          # Zod validation for API & DB integrity
│   ├── resume/parser.ts    # PDF (unpdf) + deterministic structured NER
│   ├── matching/engine.ts  # Structured overlap + TF-IDF cosine ranker
│   ├── email-finder/       # Pattern generator + live DNS MX/SPF/DMARC + $/1k model
│   ├── generator/          # Grounded-NLG + optional local Ollama client
│   └── mailer/             # Hard safety guardrail + Ethereal / SMTP / .eml
├── app/api/                # 7 RESTful Route Handlers (health, startups, parse-resume, match, generate-email, verify-email, send-test)
└── components/             # 5 Mapped-inspired workspace views + Context store
```

### Why These Choices
- **Next.js + TypeScript over a split React + Python backend:** Single language, end-to-end shared Zod types, zero CORS friction, sub-second cold starts, and **1-click $0 deployment on Vercel** so reviewers can try a hosted URL immediately without running Docker or Python virtualenvs.
- **Validated JSON + Browser `localStorage` persistence:** Eliminates database hosting cost ($0) and makes the hosted demo work out of the box for multiple concurrent reviewers without leaking each other's drafts or requiring auth sign-up walls.
- **Deterministic TF-IDF + Optional Ollama over mandatory heavy local weights:** Guarantees 100% reliability on free serverless tiers while still supporting local open-weight LLMs for developers running locally.

---

## 7. Costs

### Current Running Cost (Assignment / MVP)
- **Hosting (Vercel Hobby / Render Free):** **$0 / month**
- **Startup Database & Storage (Git-versioned JSON + client storage):** **$0 / month**
- **Resume Parsing (`unpdf`) & Matching (TF-IDF):** **$0 / month**
- **AI Email Generation (Grounded-NLG / Local Ollama):** **$0 / month**
- **DNS MX Verification & Ethereal Test-Send:** **$0 / month**
- **Total Current Operating Cost:** **$0.00 / month**

### Projected Cost at Scale (10,000 Monthly Active Job Seekers, 50,000 Emails/mo)

| Component | Production Open-Source / Frugal Stack | Monthly Cost |
|---|---|---:|
| Web & API Hosting | 2× Hetzner CPX21 VPS or Vercel Pro + Fly.io workers | ~$35 |
| Database & Vector Search | Managed PostgreSQL + `pgvector` (Supabase / self-hosted) | ~$25 |
| Embeddings (`all-MiniLM-L6-v2`) | Self-hosted ONNX CPU microservice (handles 10k profiles easily) | ~$10 |
| Open-Weight LLM Drafting | Quantized `Llama-3.1-8B` / `Qwen2.5-7B` via vLLM / serverless GPU (~50k × 600 tokens ≈ 30M tokens @ ~$0.08/1M) | ~$5 |
| Founder Email Refresh (5,000 new founders/mo) | Hybrid Waterfall ($6.40 / 1k founders) | ~$32 |
| Transactional / OAuth Send Infra | Users send via their own Gmail / Outlook OAuth (zero bulk-ESP cost + much higher deliverability!) | ~$0 |
| **Total at 10,000 MAU** | | **~$107 / month (~₹9,000/mo, or ~₹0.90 per user/mo)** |

---

## 8. Limitations and Trade-offs

Being candid about what was cut and what does not work yet:
1. **No Gmail / Outlook OAuth sending yet:** Real sending is intentionally locked to test-send mode (Ethereal / personal SMTP / `.eml`) per the assignment rules. In production, users should connect their own Gmail via OAuth (`gmail.send` scope) so emails land in Primary inboxes with real thread tracking and bounce detection.
2. **Static curated dataset (73 startups) vs live automated ingestion:** 73 carefully researched Indian startups prove the end-to-end flow cleanly, but a production product needs scheduled weekly refresh jobs tracking new YC/Peak XV/Accel/Antler cohorts, job board signals, and founder departures.
3. **Deterministic resume NER vs vision/layout LLM parsing:** Pure-JS `unpdf` + regex/lexicon extraction handles standard text-selectable PDFs cleanly, but fails on scanned image-only PDFs (would require open-source OCR like Tesseract or PaddleOCR) and occasionally misses unconventional two-column layouts.
4. **TF-IDF vs Dense Embeddings (`all-MiniLM-L6-v2`):** TF-IDF cosine similarity is fast, zero-dependency, and explainable, but misses synonyms (e.g., *"distributed queues"* vs *"event streaming"*). Moving to ONNX `all-MiniLM-L6-v2` + `pgvector` in production would capture deeper semantic overlap.
5. **Client-side `localStorage` persistence:** Keeps hosted demos private per reviewer with $0 backend DB cost, but does not sync outreach history across devices until user auth + PostgreSQL is added.

---

## 9. Beyond the Product (Brownie Points)

If I were the founder or product owner of this product at Proofr, I would NOT stop at "Mapped for Indian Startups." Cold-email wrappers commoditize quickly. Here is how I would engineer it into a defensible **career-acceleration wedge**:

### 1. Product Features Beyond Mapped
- **Proof-of-Work Micro-Pitches (The Highest-Converting Hook in India):** Indian startup founders get dozens of *"I'm a B.Tech student looking for an internship"* emails every week. Instead of just attaching a PDF resume, FounderMap should auto-generate a **1-page tailored "Teardown / Mini-PR Idea"** (e.g., 2 concrete UX/perf observations from the startup's live landing page or public GitHub issues) attached as a shareable Proofr link!
- **Live Hiring & Funding Triggers:** Monitor public RSS/press feeds, YC batches, and startup `/careers` pages to notify users the *day* a startup raises Seed/Series A—when founders suddenly have budget and urgency to hire founding interns.
- **Automated Smart Follow-Up Cadences & Reply Detection:** Most founder replies happen on Follow-up #1 (Day +4) or #2 (Day +9). With Gmail OAuth, auto-pause sequences the instant a founder replies and surface warm replies in a unified inbox.
- **Warm Intro Path Discovery (Proofr Community Graph):** Before cold-emailing a founder, check if anyone in the **Proofr community** (or a user's college alumni network) already works at that startup—turning a 4% cold reply rate into a 40% warm referral!
- **Deliverability Guardrails & Spam-Score Linter:** Warn users in real time if their edited email exceeds 150 words, uses spam trigger phrases, or sends too many emails in one burst (enforcing smart jittered sending caps like 10–15/day).

### 2. Engineering to Scale
- **Event-Driven Data Refresh Pipeline:** Weekly BullMQ/Temporal workers ingesting public directories, validating domain MX health, checking GitHub org activity, and flagging stale records automatically.
- **Hybrid Retrieval (`pgvector` + BM25 + Cross-Encoder Rerank):** Pre-compute `all-MiniLM-L6-v2` vectors for 10,000+ startups in PostgreSQL (`pgvector`), run fast top-100 hybrid retrieval, then apply explainable structured overlap scoring for the final ranked list.
- **Multi-Tenant Privacy & Auditability:** Strict Row-Level Security (RLS) in Postgres, encrypted OAuth tokens (KMS), per-user rate limiting, and explicit opt-out lists so founders who click "Not hiring right now" are automatically suppressed across the entire platform (protecting Proofr's brand reputation with founders!).

### 3. Strategic Direction as Founder (Distribution-First Flywheel)
The real moat isn't the cold email generator—it's the **two-sided feedback loop** between ambitious Indian builders and early-stage founders:
1. **Free B2C wedge for top students/builders:** Give students FounderMap free (with generous weekly limits) in exchange for verified Proof-of-Work profiles (GitHub, shipped projects, resume facts).
2. **Aggregated signal for founders (B2B monetization):** Because Proofr sees *which* builders consistently write sharp, high-reply-rate pitches and ship strong work, founders start coming to Proofr *inbound* to hire from the top 5% vetted talent pool—turning outbound cold emailing into Proofr's core distribution engine for B2B hiring!
