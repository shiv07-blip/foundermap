# FounderMap — Open-Source Cold Outreach for Indian Startups

> Inspired by [mpped.com](https://mpped.com), re-engineered from first principles for **startups in India** using **100% open-source tools, zero paid API keys, live DNS/MX email verification, and strict anti-hallucination grounding**.

Built for the **Proofr Founding Full-Stack Tech Internship** assignment.

---

## What It Does (5-Screen End-to-End Flow)

1. **Add Your Background (`Background`)** — Multi-step Mapped-style onboarding. Upload a PDF/TXT resume (parsed locally via open-source `unpdf`) or load a 1-click sample profile, answer 2 quick prompts, and review/edit the **"What FounderMap read"** structured facts panel.
2. **Find the Right Founders (`People`)** — Curated database of **73 high-signal Indian startups & founders** across AI/LLMs, Developer Tools, Consumer Tech, Fintech, B2B SaaS, DeepTech/Space, Climate, and HealthTech—ranked dynamically by a hybrid open-source scoring engine (structured overlaps + role fit + TF-IDF semantic similarity).
3. **Profile View (`Drawer`)** — Click any row to inspect founder experience, education, startup snapshot, recent milestones, explainable score breakdown, and run a **live DNS/MX/SPF/DMARC check** on the startup's real domain.
4. **Review & Test-Send Emails (`Emails`)** — Split-screen email studio pairing an editable composer (with 3 angles, word count, **Verified Grounding Facts** bar, **Week-1 Proof-of-Work Micro-Pitch** 1-click P.S. generator, optional local **Ollama** open-weight LLM mode, and zero-key **Grounded-NLG** default) alongside the founder's full profile. Includes a **hard safety guardrail** preventing any email from ever being sent to a real founder—test sends go only to your own inbox via Ethereal preview, optional personal SMTP, or downloadable RFC-822 `.eml`.
5. **Track Outreach (`Outreach`) + Email Engine (`Email Engine`)** — Mini-CRM pipeline (`Drafted → Test Sent → Follow-up Due → Replied → Call Scheduled`) plus an interactive **4-Stage Multi-Signal Email Discovery Workbench** (Website public signals → GitHub public org events → DNS MX/SPF/DMARC → Non-intrusive SMTP `RCPT TO` / catch-all probe), a **measured 15-startup empirical benchmark table**, and a **Cost-per-1,000-Founders Calculator**.

---

## System Architecture

```mermaid
flowchart LR
  UI["Next.js 15 App Router UI\n(5 Mapped-Inspired Screens)"] --> API["Validated REST API Routes\n(Zod Schemas)"]
  API --> Parser["Resume Parser\n(unpdf + Deterministic NER)"]
  API --> Matcher["Hybrid Ranking Engine\n(Structured Overlap + TF-IDF Cosine)"]
  API --> Gen["Zero-Key Email Generator\n(Grounded-NLG + Optional Local Ollama)"]
  API --> Verifier["Email Discovery & Verifier\n(Pattern Ranker + Node DNS MX/SPF/DMARC)"]
  API --> Mailer["Safe Test Mailer\n(Hard Domain Guardrail + Ethereal / SMTP / .eml)"]
  Matcher --> DB["Curated Indian Startup DB\n(73 Startups, Zod-Validated JSON)"]
```

---

## Zero API Keys Required

| Component | Open-Source / Free Choice | Paid API Keys? |
|---|---|---|
| PDF Resume Parsing | `unpdf` (pure JS, serverless-safe) | **None** |
| Semantic + Structured Matching | Custom TypeScript TF-IDF + Structured Scorer | **None** |
| Email Drafting | Built-in Grounded-NLG + optional local **Ollama** (`llama3.2` / `qwen2.5`) | **None** |
| Email Domain Verification | Node `dns.promises` (MX, SPF, DMARC) + Pattern Ranker | **None** |
| Safe Test-Send Delivery | `nodemailer` + free Ethereal sandbox / `.eml` / optional personal SMTP | **None** |

---

## Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Run in development mode
npm run dev
# Open http://localhost:3000

# 3. Run full quality gate (typecheck, ESLint, Vitest, production build)
npm run check

# 4. Validate curated startup dataset (+ optional live DNS MX check on sample)
npm run verify:dataset
npx tsx scripts/verify-dataset.ts --dns
```

### Optional: Enable Local Ollama Open-Weight LLM Drafting
If you have [Ollama](https://ollama.com) installed locally:
```bash
ollama pull llama3.2
# Start FounderMap and toggle "Use Local Ollama" in the Emails studio
```
If Ollama is not running, FounderMap seamlessly uses its zero-key **Grounded-NLG** engine.

---

## Documentation Included

- **[docs/METHODOLOGY.md](./docs/METHODOLOGY.md)** — Full 9-section Methodology Document in the exact heading order required by Proofr (Approach, Data sourcing, Email-finding method & $/1k cost math, Matching & personalisation, Tools & AI used, Tech stack & architecture, Costs, Limitations & trade-offs, Beyond the product).
- **[docs/TALLY_SUBMISSION_ANSWERS.md](./docs/TALLY_SUBMISSION_ANSWERS.md)** — Concise copy-paste answers ready for the Tally submission form.

---

## Safety & Ethics

- **No ToS-violating scraping:** All 73 startup entries were curated from public official websites, open-source GitHub orgs, YC public directory, and public press announcements.
- **No real founders emailed:** `assertSafeTestRecipient()` enforces a hard domain block preventing any test email from targeting a founder's company domain.
- **Zero secrets in repo:** No API keys, tokens, or credentials exist anywhere in this codebase.
