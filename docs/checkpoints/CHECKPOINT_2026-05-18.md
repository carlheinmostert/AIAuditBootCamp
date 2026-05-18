# Checkpoint — 2026-05-18

State of the **AI Audit Boot Camp** methodology as of this date. First checkpoint in the repo's history.

---

## 1. What we are building

A methodology for safely adopting AI tools (specifically Claude Desktop Chat and Claude Desktop Cowork in scope at v1) inside regulated organisations — Financial Services and Legal as the first two industry variants. The output is a **Plan** that brings a Client to **AI Adoption Clearance**: documented, defensible sign-off from every institutional gate-keeper (Compliance, Risk, Legal, InfoSec, Data Protection, Internal Audit) that would otherwise block sanctioned AI use.

The methodology is delivered through two SKUs:

- **Boot Camp Bespoke** — ~160-hour, 6-week engagement for Small / SME / Mid / Enterprise.
- **Boot Camp Essentials** — productised ~30–50-hour, 3–4-week engagement for Solo / Micro.

Same methodology IP; Firm-Size Profile parameter drives artifact intensity and engagement shape.

## 2. Foundational principles (locked)

Two non-negotiable principles underpin everything:

1. **Independent Advisor Posture** — we specify, we never sell. No vendor reselling, no commission referrals, no white-labelling. Methodology IP is presented and licensed; products are recommended honestly through the Vendor Selection Specification.
2. **Accountability Preservation Principle** — we equip; we never assume. The Client's institutional accountabilities and the operator's professional accountabilities remain entirely with them; the methodology provides structures and tools that *support* their discharge, never substitutes that *transfer* them.

## 3. Methodology shape (locked)

| Decision | Locked at |
|---|---|
| Plan is the deliverable; we walk away after handover | Foundational |
| Two-journey model — Stage 1 (Clearance, we run) + Stage 2 (Execution, client runs) | Foundational |
| Six phases — three in Stage 1, three in Stage 2, with Handover Document at boundary | Foundational |
| Firm-Size Profile parameter (Solo / Micro / Small / SME / Mid / Enterprise) drives intensity | Foundational |
| Two SKUs (Bespoke / Essentials) decoupled from Deployment Profile (Solo / Pilot / Enterprise) | Foundational |
| Maturity Path concept — Plan specifies current Deployment Profile + Graduation Triggers + target Profile | Foundational |
| Buyer is the business owner; Gate-Keepers are addressed but Owner signs the cheque | Foundational |
| Industry-aware (FS first, Legal second); FSP is first live test client | Foundational |

## 4. Active artifacts and versions

| Artifact | Version | Location |
|---|---|---|
| **CONTEXT.md** — glossary of canonical terms | living | `CONTEXT.md` |
| **Content Gateway Specification** — vendor-neutral capability spec (G1–G10) | **v0.2 (2026-05-18)** | `specs/content-gateway-specification.md` |
| **Reference Architecture A** — Brokered Chat with MCP via Proxy | **v0.2 (2026-05-18)** | `specs/reference-architecture-a.md` |
| **Architecture A diagram** — deck-ready SVG | tracks RefArch-A | `specs/diagrams/architecture-a.svg` |
| **Reference Architecture B** — Native Claude Desktop + Local Gateway | not started | `specs/reference-architecture-b.md` (forthcoming) |
| **Capability Watchlist** — signals altering recommendations | not started (signals captured inline in RefArch-A §10 only) | `specs/capability-watchlist.md` (forthcoming) |

### Draft content held in conversation, not yet promoted to spec files

These pieces were drafted in detail during methodology grilling but live only in conversation history; they need to be promoted into formal spec documents in future sessions:

| Draft artifact | Shape | Disposition |
|---|---|---|
| Analogue Library v1 seed (10 rows) | AI risk → Tangible Analogue mapping with multi-vendor candidates | Promote to `specs/analogue-library.md` |
| Solutions Inventory first-pass (13 entries M-04, M-08, M-11, M-12, M-13, M-14, M-19, M-20, M-22, M-26, M-28, M-35, M-36) | Universal Inventory with industry-applicability annotations, full Implementation Patterns | Promote to `specs/solutions-inventory.md` |
| Use Case Catalog — Legal (15 rows) | Task-based; Sanctioned / Conditional / Prohibited verdicts | Promote to `specs/use-case-catalog-legal.md` |
| Use Case Catalog — Financial Services (15 rows) | Same shape; FSP-first priority | Promote to `specs/use-case-catalog-fs.md` |
| Data Sensitivity Matrix — Financial Services (10 classes, 5 universal spine + 5 FS extensions) | Sensitivity tier + Allowed Tools + Min Tier + Baseline Mitigations | Promote to `specs/data-sensitivity-matrix-fs.md` |
| Obligations Mapping exemplars (FS + Legal sample rows) | 9-column matrix incl. Source Type (External Reg / Internal Policy / Contractual) and Action verb | Promote to `specs/obligations-mapping.md` template |

## 5. Open decisions / in flight

| Topic | State |
|---|---|
| Reference Architecture A SVG style | Locked through ~10 iterations 2026-05-18; ready as the template for Reference Architecture B |
| Reference Architecture B (Native Claude Desktop + Local Gateway) | Drafting next; should match RefArch-A's section structure and SVG style |
| Capability Watchlist as standalone artifact | Pending; signals currently inline in RefArch-A §10 only |
| Reference Architecture A pending iteration items (per latest Q in conversation) | 6 numbered items awaiting Carl's reaction before locking RefArch-A SVG style |
| Phase mechanics (week-by-week shape of the Engagement) | Q12 in grilling; deferred pending other architecture work |
| Industry regulatory base layers (FS + Legal pre-loaded regulations) | Deferred |
| Pitch deck shape and assembly | Future |

## 6. Active product / vendor watchlist (2026-05-18 snapshot)

Per the May 2026 product landscape research, three vendors warrant quarterly tracking:

- **Strac** — closest single commercial fit for the Anonymisation Proxy / endpoint interception role; reversal API to be confirmed in writing during any procurement.
- **Cyberhaven** — Spring 2026 release explicitly targets agentic AI security; enterprise-tier.
- **Limina** (formerly Private AI, rebranded March 2026) — strongest reference engine; verify reversibility documentation post-rebrand.

Architecture A frontend research surfaced additional names:

- **LibreChat** — Pilot Profile recommended Chat Frontend (MIT licence, OAuth/OIDC, sandboxed Code Interpreter, MCP via streamable-HTTP).
- **Open WebUI** — Enterprise Profile recommended (SCIM, RBAC, three-level audit verbosity); verify licence terms (revenue-share clause for >50 users).
- **Cherry Studio** — Solo Profile recommended (native Anthropic-protocol custom endpoint, MCP client, manual-approval FileSystemServer).
- **TypingMind Custom** — commercial alternative for Enterprise with vendor-attested SOC 2 Type II.
- **AnythingLLM** — disqualified until issue #5234 (custom Anthropic base URL) ships.
- **Big-AGI** — disqualified until MCP support ships (issue #892).
- **Grepture** — canonical Anonymisation Proxy reference; reversible PII tokenisation as headline feature; verify file-upload handling.
- **Obot MCP Gateway** — only OSS gateway with arbitrary MCP request/response filtering and audit.

## 7. Deck callouts identified

Topics requiring dedicated callout slides in the eventual pitch deck:

1. **"If you anonymise the query, how does the tool actually find anything?"** — bi-directional MCP Gateway / Siemens calendar worked example. Documented in Reference Architecture A §3.4.1.

(More callouts will be added as sharp questions surface during methodology development.)

## 8. What's next

Immediate next moves (queued):

1. Lock Reference Architecture A SVG style after Carl's reactions to the pending 6 items.
2. Draft Reference Architecture B with matching style.
3. Create Capability Watchlist as standalone artifact.
4. Update Gateway Specification to v0.3 if any new architectural learnings emerge from Reference Architecture B drafting.
5. Promote in-conversation draft artifacts (Analogue Library, Solutions Inventory, Use Case Catalogs, Data Sensitivity Matrix) into formal spec files.

Future (queued):

6. Phase mechanics — Q12 in the grilling (week-by-week shape of the Engagement, hour allocations per phase, workshop cadence, gating).
7. Industry regulatory base layers (FS + Legal pre-loaded reg packs).
8. Buyer persona detail.
9. Pricing / engagement model details.
10. First-pass pitch deck assembly.

## 9. Repo conventions established this session

- Documents version themselves independently; methodology brand stays "AI Audit Boot Camp" with two SKUs (Bespoke + Essentials) sitting below it.
- Spec documents follow the structure: Purpose · Scope · Architectural Principles · Capabilities · Profiles · Compliance · Failure Modes · Conformance · Versioning · Change log.
- SVG diagrams: navy + amber palette; orthogonal line routing only (no diagonals); load-bearing constraints emphasised visually; vendor names appear only in muted-grey "candidate" annotations.
- Memory and methodology IP are separated: methodology IP lives in the repo; Claude's session memory lives in `~/.claude/projects/-Users-chm-dev-AIAuditBootCamp/memory/` and does not sync.
