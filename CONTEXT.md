# Context — AI Audit Boot Camp methodology

Glossary of canonical terms for the engagement. No implementation details.

## Terms

### The Plan
The single deliverable of a six-week engagement. A self-executable specification
that brings the Client to AI Adoption Clearance, detailed enough that the
Client can execute it using any qualified consultants or internal capabilities —
i.e., we can walk away after delivery and the work still proceeds.

The Plan is the product. Technical implementation, employee training, and
ongoing operation are *not* in scope of the initial engagement; each is a
separately-proposed follow-on.

### AI Adoption Clearance
The end state The Plan steers toward: documented, defensible sign-off from
every institutional gate-keeper that would otherwise block sanctioned use of
in-scope AI tools — typically Compliance, Risk, Legal, InfoSec, Data
Protection, and Internal Audit.

The methodology is explicitly *not* about employee AI fluency. Fluency is a
separate engagement that becomes possible only after Clearance is achieved.

### Engagement
The fixed-price effort that produces The Plan. Delivered through one of
two SKUs:

- **Boot Camp Bespoke** — full ~160-hour, 6-week engagement for Small /
  SME / Mid / Enterprise Firm-Size Profiles. Custom-built, multi-stakeholder.
- **Boot Camp Essentials** — productised ~30–50-hour, 3–4-week engagement
  for Solo / Micro Firm-Size Profiles (and lower-end Small). Heavily
  templated, owner-led.

Same methodology IP underneath; Firm-Size Profile drives artifact
intensity and engagement shape.

The methodology brand "AI Audit Boot Camp" sits above the SKUs; the SKU
names sit below it on materials. SKUs are deliberately named by
engagement shape (Bespoke vs. Essentials), not by firm size, because the
choice between them is partly about size but also about complexity,
regulatory exposure, and how much custom thinking the Client needs —
size correlates with the choice but doesn't define it.

### Firm-Size Profile
A methodology parameter that drives artifact intensity, Pipeline
deployment profile, and SKU selection. Six values:

- **Solo** (1) — sole practitioner; owner = COLP/COFA = DPO = everything.
- **Micro** (2–5) — owner-led; no separate compliance function.
- **Small** (6–25) — informal or part-time compliance role.
- **SME** (26–100) — emerging dedicated compliance function.
- **Mid** (101–500) — full compliance / risk / audit functions.
- **Enterprise** (500+) — multi-team compliance organisation.

Profile drives SKU selection: Solo / Micro → Boot Camp Essentials;
Small / SME / Mid / Enterprise → Boot Camp Bespoke. Lower-end Small may
elect Essentials depending on complexity.

The Firm-Size Profile is established in Phase 1 from the Client Profile
and locked into the Engagement Snapshot. Specific artifacts that vary
by Profile:

- **Anonymisation Pipeline** — Enterprise profile (four build paths) vs.
  Solo Profile (prescribed desktop utility, regex + small Vocabulary,
  ephemeral reversal map).
- **M-19 Mandatory Human Review** — standard (qualified reviewer ≠ author)
  vs. Solo variant (structured self-review + optional peer-firm referral
  + cooling-off pattern).
- **Governance Charter** — multi-role rituals vs. owner self-governance.
- **Internal Policy rows in Obligations Mapping** — usually empty for
  Solo/Micro; Action mix shifts from Amend/Retire to Author.
- **Validation Interview** — multi-stakeholder workshop vs. owner-only
  working session.

### Methodology
The repeatable process by which an Engagement is run. Industry-aware
(Financial Services, Legal first) and tool-specific (Claude Desktop Chat,
Claude Desktop Cowork first). Expanded as new tools are added.

### Risk
A specific way a Client can be harmed by adopting an in-scope AI tool.
Every Risk in the methodology has:
- a tangible analogue (an already-accepted Risk the Client carries today,
  typically from cloud document providers or similar SaaS)
- one or more Canonical Mitigations from the Solutions Inventory.

### Canonical Mitigation
A named, reusable solution to a Risk. Mitigations live in the Solutions
Inventory and are versioned independently of Engagements.

### Solutions Inventory
The curated, versioned catalog of Canonical Mitigations. Methodology IP.

Structure: one Universal Inventory with industry-applicability annotations
per entry (not per-industry inventories). Each entry contains:
`M-ID | Title | Category (Data / Policy / Supervision / Audit / Technical
/ Contractual) | Description | Implementation Pattern | Risks mitigated
(AL-IDs) | Min Tier | Evidence Artifact produced | Cost/effort (L/M/H) |
Industry applicability | Maturity`.

Implementation Pattern is the canonical "how to operationalise this"
section that makes the Mitigation executable by any qualified party.
Named vendor / tool references appear where useful and are marked
"Reference, not endorsement."

Planned future entries include MDM enforcement, Egress Proxy / DNS Filtering, and EDR as foundational Technical-category Canonical Mitigations — flagged here because Architecture A's composite-enforcement claim (see `specs/reference-architecture-a.md` §6.1) references them as if they exist.

### Engagement Snapshot
Living Inventory + Engagement Snapshot model: the master Solutions
Inventory evolves continuously, but each Plan freezes a version-stamped
snapshot of the entries it references at delivery date. The Client's
audit trail uses the snapshot; the master may move on.

### Accountability Preservation Principle
A foundational principle of the methodology: **we equip; we never assume.**
The Client's institutional accountabilities (data security, compliance,
audit, regulatory supervision) and the operator's professional
accountabilities (output quality, citation accuracy, soundness of
conclusions) remain entirely with them. The methodology provides
structures, templates, and tools that *support* the discharge of those
accountabilities — never substitutes that *transfer* them.

Two parallel applications:

- **Institutional layer.** Risk Register, AUP, Obligations Mapping,
  Governance Charter, Pipeline architecture, etc. — these equip the
  firm to discharge institutional duties. The firm remains accountable.
- **Professional layer.** M-19a Self-Review Checklist; M-19b Output
  Critique Skill — these equip the operator to discharge their
  professional duty. The operator remains accountable.

This principle is what allows the methodology to be useful without being
exposed. It is also the honest answer to the latent prospect question
*"if something goes wrong, who is liable?"*: **the Client is, and always
was. We make their liability well-supported and well-documented, but we
do not assume it.**

### Independent Advisor Posture
A foundational positioning principle of the methodology: we specify, we
never sell. Anything the Client builds or buys to satisfy the Plan is
the Client's own procurement, not our product. We do not resell, white-
label, refer for commission, or otherwise have a financial interest in
what the Client deploys.

What we *do* offer is rigorous, honest product analysis as part of the
Vendor Selection Specification — "here are the candidates that could
satisfy this spec; here are their trade-offs; the choice is yours." The
analysis carries weight precisely because we don't sell any of them.

This posture is non-negotiable: it is what allows the methodology to
remain credible across product cycles, across competing vendors, and
across years. Any drift toward "and by the way, we also resell X" would
collapse the trust premise.

### Reference Architecture
A standalone, vendor-neutral specification of a *full-stack* architecture
that satisfies the Capability Catalogue's Content Control dimension
(G1–G10) and supports the other four dimensions (Functional, Operational,
Compliance, Trust posture) appropriate to the target Profile. Defines
roles, data flows, capability-coverage, Profile-specific guidance,
Bypass Control requirements, and Compliance posture. Separately
maintained from the *Technology Fill* — the dated, mutable list of which
products currently realise each role.

The methodology offers two Reference Architectures:

- **Architecture A — Brokered Chat with Optional Agentic Tool Calls via MCP.**
  Off-the-shelf chat frontend + anonymisation proxy + LLM API + optional
  MCP server pool. Single chokepoint. Documented in
  [specs/reference-architecture-a.md](specs/reference-architecture-a.md).
- **Architecture B — Native Claude Desktop with Local Gateway.**
  Claude Desktop + Cowork + locally-deployed Gateway. Multiple ingress
  paths. Documented in `specs/reference-architecture-b.md` (forthcoming).

Choice between A and B is driven by the Client's Use Case Inventory.
Specific use cases requiring per-user-workstation filesystem agency,
native desktop-app orchestration, or vendor-attested certification of
the chat UI itself → Architecture B. Otherwise → Architecture A
(default for most Profiles per 2026-05-18 vendor research).

A Client may operate both Architectures in parallel for different
Use Cases.

### Demonstrator
A single-host proof-of-concept artifact that operationalises a Reference
Architecture for empirical validation. Distinct from production deployment
templates (which target multi-user firm infrastructure) and from
Engagement-Snapshot Plan Pack artifacts (which are Client-customised).
Demonstrators are reproducible by methodology owners, sales engineers,
and prospects on their own hardware — typically a single MacBook with
Docker Desktop. They let the headline architectural claim be tested in
under an hour without firm-scale deployment.

Demonstrators are versioned and verify-flagged: each step that depends
on an unverified vendor docs claim is marked `[verify]` so the operator
knows where to expect deviation.

Demonstrators live under `docs/test-runbooks/` in the methodology IP
repo and are surfaced in the methodology portal under "Demonstrators".
The first published Demonstrator is the Pilot tier Mac Test for
Architecture A (LibreChat + Grepture + Claude API via Docker Desktop).

### Technology Fill
The dated, mutable, per-Profile list of candidate products that realise
each role in a Reference Architecture. Refreshed quarterly via the
Product Landscape Refresh. The Reference Architecture itself does not
change as products evolve; only the Technology Fill does.

### Capability Watchlist
A standalone artifact listing the specific capability changes that
would alter the methodology's architecture recommendations. Documented
in `specs/capability-watchlist.md` (forthcoming). Examples: "Claude
Desktop exposes a pre-submission filter API" (changes Architecture B
materially); "LibreChat ships scheduled tasks" (closes a gap in
Architecture A); "AnythingLLM #5234 ships" (re-qualifies AnythingLLM
as Architecture A frontend).

### Content Gateway
The methodology component (conceptually one, operationally a composition
of layers) that all content destined for an In-Scope AI Tool must pass
through. Addresses ten capabilities (G1–G10): paste, file upload, URL
fetch, agentic filesystem read, MCP allowlist enforcement + audit +
relay, multi-layer detection, reversal map, audit log, vocabulary
management, class-conditional behaviour.

G1–G10 are now specified as the **Content Control** dimension of the
Capability Catalogue
([specs/capability-catalogue.md](specs/capability-catalogue.md), §2).
The Catalogue (which supersedes the standalone Content Gateway
Specification v0.2 from 2026-05-18) is methodology IP, vendor-neutral,
and stands independently — any qualified developer can build a
composition of components that satisfies the Content Control dimension;
any product that satisfies a portion of it can substitute for a custom
build for that portion. The Catalogue's other four dimensions
(Functional, Operational, Compliance, Trust posture) frame the
remaining decisions any candidate component must answer to be
adoptable in a regulated firm.

**Foundational design fact (validated by market research 2026-05-18):
no single commercial product satisfies all ten capabilities today.**
The Gateway is therefore typically realised as a composition. A Client
who buys a single product and calls it the Gateway has been mis-sold
partial coverage. The methodology's Vendor Selection Specification
uses the Gateway Specification as the conformance rubric.

### Vendor Selection Specification
A Plan Pack artifact: structured comparison framework that scores candidate
products against the architecture requirements of the Plan (notably the
Content Gateway), the Client's existing stack, integration cost, and
ongoing maintenance posture. The Plan does not pick a vendor on the Client's
behalf — it specifies how to pick. This keeps methodology IP de-coupled
from vendor cycles and preserves Stage 2 execution flexibility.

The Specification carries a per-capability vendor matrix (G1–G10 × candidate
products) plus a composition recommendation per Firm-Size Profile.

### Product Landscape Refresh
An annual methodology operation: re-score the canonical build paths
(currently four: Build-on-Private-AI / Enterprise-DLP-extension /
Purpose-built-AI-guardrail / Open-source-on-Presidio) against the current
market. The architecture in the Plan is stable; the product mapping is
volatile. Without a refresh cadence the methodology rots.

The Engagement Snapshot mechanism already supports per-Client stability —
the Refresh updates the master Inventory and Vendor Selection
Specification template; existing Client snapshots remain unchanged unless
the Client commissions a refresh under their Phase 6 retainer.

### Mitigation Maturity (promotion path)
Three statuses for Inventory entries:
- **Client-Specific** — surfaced in one Engagement only; does not enter
  the Inventory.
- **Candidate** — admitted to the Inventory as Draft; usable but flagged.
- **Ratified** — Stable Maturity; fully canonical.

The promotion path Client-Specific → Candidate → Ratified is the
editorial process that keeps the Inventory honest.

### Stage 1 — Clearance Journey
The portion of the methodology *we* run. Phases 1–3. Ends with delivery of
The Plan (a.k.a. the Handover Document). This is what the Client pays for in
the six-week, ~160-hour Engagement.

### Stage 2 — Execution Journey
The portion of the methodology the *Client* runs after handover. Phases 4–6.
Out of scope of the Engagement. The Plan specifies Stage 2 in enough detail
that the Client can execute it with any qualified party. We may offer a
separately-priced retainer that plugs into Phase 6 (ongoing governance).

### Handover Document
A second name for The Plan, used when emphasising the Stage 1 → Stage 2
transition. Same artifact.

### Buyer
The person who signs the check. Owner / CEO / Managing Partner / business
unit head. Motivated by productivity unlock, not by compliance hygiene. Sees
their own compliance function as a blocker — politely.

For Solo and Micro Firm-Size Profiles the Buyer *is* the Gate-Keeper *is*
the entire compliance function. The "Internal Champion" dynamic doesn't
apply; the owner blocks themselves out of personal liability concern.

### Gate-Keepers
The institutional functions whose sign-off The Plan must produce: Compliance,
Risk, Legal, InfoSec, Data Protection, Internal Audit. *Not* the Buyer, but
the Buyer cannot proceed without them. The Plan's artifacts are addressed
primarily to Gate-Keepers; the deck and narrative are addressed primarily
to the Buyer.

### Internal Champion
The Gate-Keeper (often the CCO or CRO) who, once given a defensible
"yes" framework, converts from blocker to advocate. The Engagement succeeds
the moment this conversion happens inside the Client organisation.

### Obligation
Anything that binds the Client's permitted use of AI tools. Three Source Types:

- **External Regulation** — laws, regulator rules, supervisory expectations.
  Immutable; the Plan must satisfy them.
- **Internal Policy** — the Client's own written rules. Adjustable; the Plan
  may recommend amending or retiring them.
- **Contractual Obligation** — bindings imposed by counterparties (client
  MSAs/DPAs, Outside Counsel Guidelines, insurance terms). Negotiable;
  the Plan may recommend renegotiation or accepted restriction.

### Obligations Mapping
The artifact (user-facing name: "Regulatory Mapping") that lists every
Obligation that bites on AI use, with the Canonical Mitigation that
satisfies it, the Evidence Artifact that proves the Mitigation is in
place, and the Action verb that applies (Satisfy / Amend / Renegotiate /
Retire / Accept).

Internal Policies that are stricter than their underlying External
Regulation and unjustified are surfaced as candidates for amendment.
This is one of the most commercially valuable outputs of the Engagement.

### In-Scope Tool
An AI tool the methodology v1 covers with first-class Risk Register
rows, Canonical Mitigations, and Obligations Mapping entries. Adding a
new In-Scope Tool is a discrete, productisable methodology extension.

The v1 In-Scope Tools are:

- **Claude Desktop Chat** — the Claude desktop app (macOS / Windows)
  used conversationally. Employee opens it, types or pastes content,
  gets a response, copies output back into their workflow. Local file
  attachments via the app UI permitted. Risk surface dominated by what
  gets pasted in and whether the account tier provides zero-data-retention.

- **Claude Desktop Cowork** — Claude operating in agentic mode on the
  user's desktop (Cowork extension granting Claude read/act capabilities:
  read files, run tools, browse, edit local files, send messages, hit MCP
  servers). Same underlying app; act-on-the-machine capabilities added.
  Risk surface materially larger than Chat — Claude can exfiltrate
  without explicit paste, act on the user's behalf in connected systems,
  and the supervision model shifts from "review every response" to
  "review every action."

### Out-of-Scope Tools (v1)
Named explicitly so sales conversations have a defensible scope answer:
`claude.ai` web chat, Claude Code (CLI), Claude via API/SDK in custom
applications, third-party apps embedding Claude, competing AI vendors
(ChatGPT, Copilot, Gemini, etc.). Coverage of any of these is a
separately-scoped methodology extension.

### Risk Register
The artifact that lists every Risk applicable to the Client's sanctioned use
of In-Scope Tools. Each row carries an Inherent rating and a Residual rating
(qualitative H/M/L on Likelihood and Impact). Each row references one or
more Canonical Mitigations and one or more rows of the Analogue Library
plus a Client-Specific Tangible Analogue captured during Phase 1.

Where a Risk applies to both Chat and Cowork but with materially different
severity, the row carries dual severity ratings. Where a Risk is unique to
one Tool by nature (e.g., agentic action overreach), it gets its own row.

### Analogue Library
The pre-built, versioned catalog shipped with the methodology — *Layer 1*
of the analogue model. Each row maps an AI Risk class to multiple
candidate Tangible Analogues (a small universe, not a per-client claim).
Each candidate analogue carries Tags (industry, firm-size band, regulatory
status, technology stack signals, operational pattern) that drive filtering
into a Client Analogue Set in Phase 1.

The Library is methodology IP. A new In-Scope Tool generally adds Library
rows; new use cases generally do not.

### Client Analogue Set
*Layer 2* of the analogue model. The per-Client subset of Library analogues
that actually apply, plus any Client-specific analogues surfaced in Phase 1.
Built from the Library by filtering against the Client Profile and validated
in the Week 1 Validation Interview. This is the analogue set that appears
in the Client's Risk Register and Plan — never the raw Library.

### Client Profile
Structured description of the Client's existing third-party landscape:
sanctioned SaaS, outsourced functions, regulatory status, M365/Google
stack, presence of e-discovery / DMS / transcription functions, etc.
Drives the Library Filter that produces the candidate Client Analogue Set.

### Diligence Pack
The pre-engagement questionnaire + document request that populates the
Client Profile. Asks for the Client's existing vendor / third-party risk
register, RoPA, data flow diagrams, IT AUP, and sanctioned-SaaS list.
These existing artifacts are the *primary source of truth* for analogue
matching — not interviews, not consultant judgement. Inability to produce
them is itself a Phase 1 finding.

### Use Case
A concrete employee activity performed using an In-Scope Tool: e.g.,
"summarise a client meeting transcript", "draft a contract clause",
"generate a KYC summary". Each Use Case has a typical Data Class profile
and triggers a subset of Analogue Library Risk rows.

Use Cases are *task-based primary*. Where the verdict depends on the
employee's role (e.g., a task acceptable for senior associates but not
trainees), the role nuance is captured in the separate Role Authority
Matrix, not by inflating the Use Case row count.

### Echo-back Use Case
A Use Case in which the model reproduces tokenised entities verbatim in
its response. The Anonymisation Proxy's reversible tokenisation
(`mask_and_restore`) restores the placeholders to cleartext on egress
to the client, yielding a clean round-trip. Examples: drafting an email
to a named contact, writing a reply about a known matter, summarising
a record where the entities are mentioned but not analysed. Architecture
A handles these cleanly.

### Reasoning-about Use Case
A Use Case in which the model must inspect, classify, or reason about
the actual values of entities — not merely echo them. Examples: "is
this email from a sanctioned domain?", "is this a UK or US phone
number?", "find duplicate contacts in this list", or asking the model
to perform PII detection or anonymisation (which the gateway has
already done, blindly to the model). Architecture A *cannot* serve
reasoning-about Use Cases, because the model literally cannot see the
entity values — they have been replaced with opaque placeholders before
reaching it. Reasoning-about Use Cases route through Architecture B
(local model with direct access to cleartext) or a different pattern.

Use Cases that mix both shapes are treated as Reasoning-about for
routing decisions: the harder constraint dominates.

### Use Case Inventory
The catalog of Use Cases for an industry. Source: pre-built Use Case
Catalog (industry-specific) shipped with the methodology, customised in
Phase 1 by interview-driven additions. Medium granularity: 25–40 rows
per industry.

Row anatomy: `UC-ID | Title | Industry tag | Typical Data Class |
Triggered Library Risks | Verdict (Sanctioned / Conditional / Prohibited)
| Required Mitigations (if Conditional) | Recommended Tool | Recommended
Tier (min)`.

The Acceptable Use Policy artifact is *derived from* the Use Case
Inventory; it is a structured enumeration, not free-text prose.

Chat-UI Use Case rows should carry an explicit shape column (Echo-back
/ Reasoning-about / Mixed) so Architecture A vs Architecture B routing
is mechanical, not interpretive. See
`specs/reference-architecture-a.md` §4.5.

### Role Authority Matrix
Companion artifact to the Use Case Inventory. Captures the rare cases
where role changes the Verdict on the same Use Case (e.g., paralegal
vs. partner authority for court filings).

### Verdict
The Plan's per-Use Case declaration. Three values only:
- **Sanctioned** — approved for the role; no special Mitigations.
- **Conditional** — approved only if the row's Required Mitigations are
  in place.
- **Prohibited** — not permitted under any combination of Mitigations
  in the current Solutions Inventory.

Prohibited Verdicts are deliberate methodology IP: their presence in the
catalog tells the prospect that we know where the bright lines are.

### Data Class
A named category of information with a defined sensitivity profile and
handling rules. Each Use Case row's `Typical Data Class` references one
or more Classes from the Data Sensitivity Matrix.

### Data Sensitivity Matrix
The artifact (also called "Data Risk Matrix" in deck-facing materials)
that formalises every Data Class the methodology recognises. Structure:
universal spine (~5 classes) plus industry extensions (~3–5 classes per
industry) yielding 8–12 effective Classes for any given Client.

Row anatomy: `Class-ID | Name | Sensitivity Tier (H/M/L) | Description
| Examples | Allowed Tools | Min Tier required | Baseline Mitigations
| Regulatory tags | Recoverability if leaked | Industry applicability`.

Two-layer design: H/M/L sensitivity on the surface (the deck-facing
visual); multi-attribute spec underneath (regulatory class, recoverability,
financial impact) drives Mitigation selection. The deck shows the surface;
the Plan Pack carries the full spec.

"Baseline Mitigations" is the column that does operational work: every
Use Case row inherits the baseline of its Data Class before any
case-specific Mitigation additions. "Allowed Tools" with "None" as a
permitted value is what gives the Matrix backbone — declaring a Class
categorically off-limits to In-Scope Tools is the data-level equivalent
of a Prohibited Use Case Verdict.
Week 1 working session in which the candidate Client Analogue Set is
walked in front of CCO / CISO / COO / Head of Compliance. Each candidate
row resolves to Confirmed, Rejected, or Augmented. Output is the locked
Client Analogue Set for the Engagement.

### Scoring Scheme
Qualitative H/M/L on Likelihood and Impact, applied twice:

- **Inherent** — pre-Mitigation severity, assuming the Tool is used without
  any of the Plan's controls in place.
- **Residual** — post-Mitigation severity, assuming all Canonical Mitigations
  named on the row are deployed correctly.

A legend in the Plan defines what H/M/L mean on each dimension. Numeric
scoring (5×5 etc.) is deliberately not used: it implies precision the
underlying analysis cannot defend.

### Tier (parameter, not a separate Tool)
The Claude account tier (Consumer / Team / Enterprise) is a parameter
of the In-Scope Tool definition, not a distinct tool. Risks are largely
tier-invariant; what changes is which Canonical Mitigations are
*available* on each tier (e.g., zero-data-retention, SSO, admin
controls, data residency commitments require Team / Enterprise).
Solutions Inventory entries are tagged with the minimum Tier they
require. The Plan typically recommends a Tier upgrade as part of the
Mitigation strategy.
