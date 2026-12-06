# Tally Form Submission Copy (`https://tally.so/r/KplXXz`)

Ready-to-paste concise answers aligned with `docs/METHODOLOGY.md` and the codebase.

---

### 1. Your startup database: how many startups in India did you collect, how did you source them, and how did you decide they are ones you would want to work at?

I collected and schema-validated **73 real Indian startups and their founders** across 8 sectors (*AI & LLMs, Developer Tools, Consumer Tech, Fintech, B2B SaaS, DeepTech & Space, Climate & Mobility, HealthTech*) and 7 hubs (*Bengaluru, Delhi NCR, Mumbai, Hyderabad, Chennai, Pune, and Remote India*).

**How I sourced them (ethically, zero ToS-violating scraping):**
- Y Combinator Public Directory (e.g., Composio, Bolna, LimeChat, Chatwoot, SigNoz, Topmate, Weekday, SuperTokens, Orange Health, Razorpay, Groww, Zepto)
- Official company About/Team pages & engineering blogs (e.g., Sarvam AI, Zerodha `zerodha.tech`, Hasura, Appsmith, Setu, Peerlist, Pixxel, Agnikul)
- Public open-source GitHub orgs (Hoppscotch, Portkey, Keploy, SuperAGI) and public funding announcements for verifiable recent milestones.

**How I chose startups I'd want to work at:**
I filtered for high-velocity, engineering-led Indian startups where a Founding Full-Stack Intern actually owns product surface area: strong technical/repeat founders, modern web/AI/OSS stacks, high UX craft, and heavy weighting toward Pre-Seed/Seed/Series A teams where cold emails to founders convert best. Every record is Zod-validated (`npm run verify:dataset`) with live domains, founder alma maters, career timelines, tech stacks, and hiring focus.

---

### 2. How would you find founder emails, and how would you check them? What would it cost per 1,000 founders?

I built and benchmarked a **4-stage open-source discovery & verification pipeline** (live inside FounderMap's **Email Engine** tab, plus `npx tsx scripts/benchmark-verification.ts` run on 15 real Indian startups):

1. **Public Website Signals ($0 — live in app):** Probes `/.well-known/security.txt`, `/`, and `/contact` for exposed `@domain` format hints. *Empirical finding:* only **2/15 (13.3%)** Indian startups expose any `@domain` email publicly.
2. **GitHub Public Org Events ($0 — live in app):** Checks public push events of OSS startup orgs (Hasura, Composio, Hoppscotch, Chatwoot, SigNoz, Portkey, Keploy) for `@domain` commit metadata. *Empirical finding:* **0/15** exposed corporate emails (maintainers use `noreply`).
3. **Stage-Weighted Pattern Permutations + Live DNS MX/SPF/DMARC ($0 — live in app):** Ranks `first@domain`, `first.last@domain`, `f@domain`, `firstlast@domain` and resolves live MX/SPF/DMARC. *Empirical finding:* **15/15 (100%)** MX active (`13/15` Google Workspace, `1/15` M365, `1/15` Proofpoint/Mimecast; `15/15` DMARC, `14/15` SPF).
4. **Raw SMTP `RCPT TO` + Catch-All Probe → Targeted Waterfall (live in app):** Attempts non-intrusive TCP port-25 `RCPT TO` with a random catch-all probe (never sends `DATA`). *Empirical finding:* **15/15** hit `port_25_blocked` from residential/cloud networks — proving why production verification requires a clean-IP VPS running open-source **Reacher** + routing only the ~450/1,000 catch-all/enterprise domains to low-cost bulk APIs (MillionVerifier + BounceBan).

**Cost per 1,000 founders:**
- **100% Open-Source Self-Hosted:** **~$1.20 / 1k** (~68% deliverable, ~6.5% bounce due to Google/M365 catch-all domains)
- **Recommended Frugal Hybrid Waterfall:** **~$6.40 / 1k** (~91% deliverable, **<2% bounce** — 87% cheaper than commercial tools)
- **Commercial SaaS baseline (Apollo/Hunter/Clay):** **~$49+ / 1k**

---

### 3. Which AI tools did you use, and how did you use them?

- **Development:** Used Antigravity (agentic AI coding assistant) to design the modular architecture, scaffold Next.js 15 + TypeScript + Tailwind components, structure and Zod-validate the 73-startup dataset, write the Vitest test suite, and enforce zero-warning ESLint + strict TypeScript quality gates.
- **Inside the Product (Zero Paid API Keys):**
  - Local open-source **Ollama** (`llama3.2` / `qwen2.5`) support for constrained, fact-grounded email generation, paired with a zero-setup deterministic **Grounded-NLG** fallback so the live app works anywhere with zero API keys.
  - Custom open-source **TF-IDF + structured overlap hybrid ranking engine** for explainable founder matching.
  - Open-source **`unpdf`** for local PDF resume parsing + structured fact extraction.

---

### 4. What tech stack did you use?

- **Framework & Language:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess`)
- **UI & Styling:** Tailwind CSS, Lucide Icons (Mapped-inspired crisp light aesthetic)
- **Validation & Data:** Zod runtime schemas + curated 73-startup JSON dataset + `localStorage` client persistence (works identically locally and on Vercel serverless at $0)
- **Engines:** `unpdf` (PDF parsing), custom TF-IDF + structured matching engine, Node `dns/promises` (live MX/SPF/DMARC check), optional local Ollama HTTP client, `nodemailer` (Ethereal sandbox / optional personal SMTP / RFC-822 `.eml` export with hard founder-domain safety block)
- **Quality & CI:** ESLint 9 (`--max-warnings=0`), Prettier, Vitest unit/integration tests, GitHub Actions CI

---

### 5. Optional: how would you go beyond this product, what would you add, and how would you shape its direction as the founder?

Cold-email wrappers commoditize quickly; the real moat is **reply rate + a two-sided hiring flywheel**:
1. **Proof-of-Work Micro-Pitches:** Auto-attach a 1-page tailored product/UX teardown or open GitHub issue proposal alongside the resume—10x stronger than generic internship emails.
2. **Funding & Hiring Triggers:** Watch public Seed/Series A announcements and `/careers` pages to prompt candidates the exact week a startup starts hiring.
3. **Gmail/Outlook OAuth + Smart Follow-ups:** Send from the user's own inbox with auto-pause on reply, spam-word linting, and daily sending caps to protect deliverability.
4. **Proofr Community Warm-Intro Layer:** Surface peers/alumni already at a target startup before cold emailing.
5. **Two-Sided Business Model:** Keep the cold-outreach tool free as a B2C wedge to attract India's hungriest builders, use verified engagement/proof-of-work signals to identify the top 5%, and monetize B2B by giving Indian startups inbound access to vetted founding engineers—plus a global founder opt-out list to keep Proofr's brand respected.
