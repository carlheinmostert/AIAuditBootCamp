# Checkpoint — 2026-05-21

State of the **AI Audit Boot Camp** methodology after the Pilot demonstrator wave (2026-05-20 → 2026-05-21). Second checkpoint in the repo's history; supersedes `CHECKPOINT_2026-05-18.md` as the current-state reference.

---

## 1. What is new since 2026-05-18

The 2026-05-18 checkpoint locked the methodology shape, foundational principles, SKUs, and the v0.2 spec documents. This wave produced:

- **Architecture A spec** advanced v0.2 → v0.8 (six version bumps over two days)
- A **complete Vocabulary IP artefact** — jurisdiction FS regex library (UK + ZA + cross-jurisdiction)
- A **working Pilot demonstrator** running on Carl's MacBook against Grepture Cloud Pro
- A **methodology portal scaffold** at `methodology-portal/` (committed to main on 2026-05-20)
- **Empirical confirmation** of Grepture's cloud-vs-OSS feature split, with multiple methodology IP corrections landed

---

## 2. Foundational principles (still locked)

Unchanged from 2026-05-18:

1. **Independent Advisor Posture**
2. **Accountability Preservation Principle**

---

## 3. Methodology shape (still locked)

All decisions from 2026-05-18 still hold. One new term locked into the vocabulary:

| Decision | Locked at |
|---|---|
| **Demonstrator** is a methodology vocabulary category | 2026-05-20 — see `CONTEXT.md` |
| **Echo-back vs Reasoning-about** Use Case taxonomy | 2026-05-20 — see `CONTEXT.md` |

---

## 4. Active artifacts and versions

| Artifact | Version | Location |
|---|---|---|
| Reference Architecture A spec | **v0.8 (2026-05-21)** | `specs/reference-architecture-a.md` |
| Content Gateway Specification | v0.2 | `specs/content-gateway-specification.md` |
| Methodology vocabulary (glossary) | living | `CONTEXT.md` |
| Project orientation | living | `README.md` |
| Architecture A canonical diagram | (unchanged) | `specs/diagrams/architecture-a.svg` |
| **Jurisdiction FS Regex Library** | **v0.1 (2026-05-20)** | `specs/vocabulary/jurisdiction-fs-regex-library.md` |
| **Jurisdiction Regex Library — Cloud Dashboard companion** | v0.1 (2026-05-21) | `specs/vocabulary/jurisdiction-fs-regex-library.cloud-dashboard.md` |
| **Jurisdiction Regex Library — drop-in rules JSON** | v0.1 | `specs/vocabulary/jurisdiction-fs-regex-library.rules.json` |
| **Pilot Mac Test runbook — OSS Docker variant** | v0.1 (2026-05-20) | `docs/test-runbooks/pilot-mac-test.md` |
| **Pilot Mac Test runbook — Grepture Cloud variant** | **v0.2 (2026-05-21)** | `docs/test-runbooks/pilot-mac-test-cloud.md` |
| Pilot architecture diagram | v0.1 | `docs/test-runbooks/diagrams/pilot-architecture.svg` |
| Methodology portal (local HTML, file://-safe) | v0.1 scaffold | `methodology-portal/index.html` |

---

## 5. What landed in Reference Architecture A spec (v0.3 → v0.8)

In commit-chronological order:

- **§6.1 Endpoint Topology and Composite Enforcement** — desktop vs web chat-UI topology distinguished on two axes: built-in enforcement (where the chokepoint sits) and composite enforcement (MDM + egress proxy + EDR collectively running around the endpoint). Honest Profile mapping that falls out: Solo desktop OK; Pilot/Enterprise web preferred unless mature composite controls demonstrated.
- **§6.1 Mobile coverage column + Mobile note** — web topology covers iOS Safari and Android Chrome natively with the same gateway chokepoint; desktop topology has no mobile story. Methodology argument: for any Client with material mobile usage, web topology is the only honest choice.
- **§6.2 Bypass Control Mechanism by Profile** — renumbered (was the §6 table); §5.1–5.3 Bypass Control bullets updated to cross-reference §6.1.
- **§4.5 Use Case Suitability — Echo-back vs Reasoning-about** — Architecture A's `mask_and_restore` handles echo-back cleanly; reasoning-about Use Cases (model must inspect / classify / reason about PII values) are *prohibited* under Architecture A regardless of firm posture and must route through Architecture B.
- **§4.6 Mode Selection — Tokenisation vs Redaction** — default is `mask_and_restore` for input PII; `redact` is the minority case for policy-prohibited categories or output filtering. Closes a long-standing methodology gap on when each mode applies.
- **§5 Profile recommendations rewritten** — Solo now defaults to **Grepture Cloud Pro**; Pilot to **Grepture Cloud Business** (only tier with zero-retention mode, AI detectors, 90d retention, Parquet export); Enterprise to **Cloud Custom**. OSS Docker reserved for source-control-required deployments.
- **§7.2 Anonymisation Proxy candidates** — split into two Grepture rows (Cloud vs OSS Docker) with AGPL §13 caveat.
- **§7.4 Reference compositions** — updated to match new §5.
- **§7.6 Grepture Capability Split (OSS vs Cloud)** — 14-row capability table distinguishing the two postures. Single biggest methodology document this wave produced.
- **§8 Failure Modes** — new Grepture-Cloud-specific Fallback Mode row; recommends fail-closed (Return error) for Pilot+ Profiles.
- **§9.1 What Architecture A provides natively** — Zero-Data Mode bullet added.
- **§2.3 Vocabulary Service definition** — extended to flag the cloud/OSS posture split.

---

## 6. Methodology vocabulary additions (CONTEXT.md)

Two new term entries:

- **Echo-back Use Case** — model reproduces tokenised entities verbatim; gateway restores them on egress; Architecture A handles cleanly.
- **Reasoning-about Use Case** — model must inspect/classify/reason about PII values; cannot be served by Architecture A.
- **Demonstrator** — single-host proof-of-concept that operationalises a Reference Architecture for empirical validation. Distinct from Plan Pack artefacts (Client-customised) and from production deployment templates (multi-user firm infrastructure).

---

## 7. Jurisdiction FS Regex Library (new Vocabulary IP artefact)

23 detection rules across three jurisdictions:

| Jurisdiction | Rules | Examples |
|---|---|---|
| UK | 9 | NI number, sort code, account number, UTR, NHS number, passport, IBAN, Companies House, VAT |
| South Africa | 10 | SA ID (with DoB validation), passport, SARS TRN, VAT, CIPC, bank account, branch code, cellphone, medical aid, FSCA FSP |
| Cross-jurisdiction | 4 | LEI, ISIN, SWIFT/BIC, international IBAN |

Two file forms:

- Main library `.md` carries the JSON-escaped (double-backslash) form suitable for embedding into an OSS `rules.json`
- Cloud-dashboard companion `.md` carries the single-backslash form suitable for direct paste into the Grepture Cloud dashboard's Find Pattern field

Both file forms cross-reference each other and the methodology spec.

---

## 8. Empirical Pilot demonstrator (status: working end-to-end)

Carl's Mac runs LibreChat (Docker, port 3080) → Grepture Cloud Pro (proxy.grepture.com) → Anthropic API. Confirmed working with reversible custom regex via the **Find & Replace action with Mode = "Mask & Restore"** (cloud Pro feature). Confirmed empirically:

- API key prefix is `gpt_...` (dashboard → API Config)
- BYOK URL-embedded route `/anthropic/<gpt_key>` works on cloud
- Cloud Find & Replace operates on extracted message content, not raw JSON body (unlike OSS) — bare-digit patterns safe in cloud
- DoB-validated SA ID regex matches `7310085184085` correctly; rejects 13-digit runs with invalid month/day/position-12

---

## 9. Outstanding / open items

### Verify-flags worth closing on next Pro engagement

- Zero-Data Mode tier gating — toggle visible on Pro UI; deep research said Business-only. Functional behaviour on Pro unconfirmed.
- Activity Log + Audit Trail tier gating (Business+ per research; verify what Pro exposes).
- Provider Keys feature mechanics — supported upstream providers, key rotation flow, fallback-chain UI.
- Whether the dashboard supports bulk-import of the regex library (or each rule must be added individually).

### Backlog

- **Grepture Cloud browser walkthrough** — Carl plans to grant browser-MCP access so a sub-agent can click through the whole dashboard and close residual verify-flags. See `memory/project_backlog_grepture_browser_walkthrough.md`.

### Open at the methodology level (next session)

- **Methodology DB structure** — Carl mentioned this as the next thread after the demonstrator wraps. No content yet.
- **Process QA** — Carl mentioned this as the second next thread.
- **AGPL-3.0 implication note in deck callouts** — Q43-b deferred from 2026-05-20; recommendation was to add the AGPL caveat to the frontend landscape memo + spec §7.2. §7.2 got the AGPL §13 caveat in v0.7; deck-callouts memo update still open.
- **Upstream Grepture issues to file** — Q43-c batch of three items (custom regex with reversibility / NER misses / docs PR for BYOK route + GREPTURE_*_TARGET env vars). Per session feedback, send to `hello@grepture.com`; draft email already in conversation context.

---

## 10. Methodology portal status

Single-file local HTML portal at `methodology-portal/index.html` (4201 → ~5000 lines now). Sidebar nav covers Overview, Process, Architecture (Pattern 1/2 placeholders), Capabilities, **Demonstrators (Cloud variant + OSS variant)**, Data Model, Glossary, Principles.

Two Demonstrator panes embedded:
- **Pilot Mac Test — Cloud variant** (stub pane with rich content + cross-link to OSS pane)
- **Pilot Mac Test — OSS variant** (full embed with inlined SVG, runbook content snapshot, copy-to-clipboard buttons on code blocks)

The cloud pane is a stub (not a full embed) — when the OSS runbook content gets edited, only that pane re-embeds; the cloud pane was intentionally minimal because the cloud runbook is short and operator-focused, not prospect-facing demo material.

**Known portal drift risk:** the OSS Demonstrator pane embeds runbook markdown as inline HTML snapshot. When the runbook source updates, the portal needs a re-embed. Two follow-up paths exist (move python http.server root up one level so `../docs/` becomes fetchable, or refactor to inline-`<script type="text/markdown">` pattern) — both deferred.

---

## 11. Repo state

- Branch: `claude/frosty-keller-4bc1e2` worktree at `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/frosty-keller-4bc1e2/`
- Main: in sync with origin at HEAD `d61c79b`
- 18 commits landed across 2026-05-20 → 2026-05-21
- A second worktree exists at `hardcore-matsumoto-d97348` with substantial uncommitted methodology work (Pattern 1/2 spec restructure, Capability Catalogue rename, master data seed v0.5, dummy engagement, schema overview). That worktree is 2 commits behind origin/main and its uncommitted state has known merge conflicts with the §6.1 / §6.2 / §4.5 / §4.6 work landed on main. Carl chose option (b) on 2026-05-20 — defer that reconciliation to a separate session under a properly-named branch (e.g. `pattern-1-2-restructure`).

---

## 12. Key methodology decisions made this wave

1. **Architecture A is now explicitly "Cloud Grepture by default"** — not vendor-neutral as the methodology IP previously implied. OSS Docker is reserved for source-control-required deployments only.
2. **Architecture B remains undefined as a written spec** — the §4.5 routing rule directs Reasoning-about Use Cases there, but the spec document is still forthcoming.
3. **Demonstrator is a first-class methodology concept** — operationalising a Reference Architecture for empirical validation is now a named artefact category, distinct from Plan Pack work.
4. **Find & Replace + Mask & Restore on Pro is the canonical reversible-custom-regex path** — the methodology no longer recommends writing a Grepture plugin for this.
5. **Jurisdiction-specific identifiers are Vocabulary IP** — UK + ZA + cross-jurisdiction library is a methodology artefact, not per-Client custom work.
