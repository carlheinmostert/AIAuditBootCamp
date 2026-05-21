# Dummy engagement seed — FincoreCapital LLP

**Date:** 2026-05-20
**Methodology version stamped on every row:** `0.5-draft`
**Database project:** Supabase `nyetowbhkdchxkpalpmy`
**Engagement ID:** `aaaaaaaa-fc01-4f1c-0000-000000000001`
**Source documents:** `CONTEXT.md`, `specs/schema-overview.md`, `specs/master-data-seed-v05.md`, `specs/reference-architecture-a.md`, `specs/capability-catalogue.md`.

This document records the first end-to-end engagement seed for the AI Audit Boot Camp methodology — Wave 2c. It populates the engagement-layer tables with a cohesive fictional FS engagement so the Data Navigator can be exercised from Phase 1 through Phase 3.

> **Note (2026-05-20):** This document was written before the data-layer rename wave (migrations 030-047). Solution IDs below appear as `S-*` (originally seeded as `M-*` and migrated in 047). Table names use the *new* names — old names appear only in historical annotation. Methodology prose ("Canonical Mitigation", "Risk Register", "Data Sensitivity Matrix", "AI Adoption Clearance") is unchanged. See [rename-migration-v06.md](rename-migration-v06.md).

---

## 1. Client profile summary

**FincoreCapital LLP** — fictional mid-tier London PE / M&A advisory firm.

| Attribute | Value |
|---|---|
| Industry | FS |
| Sub-vertical | PE Advisory / M&A |
| Headcount | 150 |
| Jurisdiction | UK |
| Regulators | FCA, ICO |
| Firm-Size Profile | **Mid** |
| SKU | **Boot Camp Bespoke** |
| Engagement status | **Plan Delivered** — Phase 3 complete, awaiting Phase 4 Gate-Keeper Clearance |
| Started | 2026-04-15 |
| Target completion | 2026-06-01 |
| Commercial terms ref | `CT-2026-FINCORE-001` |

**Tech stack.** Microsoft 365 (Outlook, Teams, SharePoint, OneDrive); Salesforce Financial Services Cloud; Datasite VDR; Bloomberg Terminal; DocuSign; Mimecast; on-prem document-management system (legacy niche vendor); Microsoft Entra ID + Intune MDM + CrowdStrike Falcon endpoint; Microsoft Sentinel SIEM.

**Sanctioned SaaS.** Microsoft 365, Salesforce, Datasite, Bloomberg, DocuSign, Mimecast.

**Existing artefacts referenced in `client_profiles.existing_artifacts`.** RoPA v3.2, AUP v6, Data Classification Standard v2, Information Barriers Policy v4, Standard Client NDA v8, AI AUP Addendum DRAFT v0.3, MNPI Handling Procedure v5 — each with placeholder doc name, owner, and last-reviewed date.

---

## 2. Engagement ID

To navigate to this engagement in the Data Navigator:

```
engagement_id = aaaaaaaa-fc01-4f1c-0000-000000000001
```

The UUID is deterministic (encoded with `fc01` for FincoreCapital, version 1) so it can be referenced by future engagement-layer work without re-querying.

---

## 3. Row counts per engagement table

| # | Table | Rows | Notes |
|---|---|---|---|
| 1 | `engagements` | 1 | The engagement root |
| 2 | `client_profiles` | 1 | One-to-one with `engagements` |
| 3 | `engagement_snapshots` | 1 | Locked 2026-04-22, end of Phase 1 |
| 4 | `client_analogue_sets` | 6 | One per AL-ID applicable to FincoreCapital |
| 5 | `use_case_inventories` | 6 | UC-001 to UC-006 |
| 6 | `risk_registers` | 10 | R-001 to R-010 |
| 7 | `risk_registers_solutions` | 23 | 1-4 Solutions per Risk (Mitigation role) |
| 8 | `obligations` | 5 | 2 External Regulation, 1 Contractual Obligation, 2 Internal Policy |
| 9 | `engagements_data_classes` | 7 | Covering DS-01 to DS-05; DS-04 appears twice (MNPI + live-deal valuation) |
| 10 | `pipeline_specs` | 1 | Pattern 1, self-hosted Azure UK-South |
| 11 | `use_case_verdicts` | 6 | 2 Sanctioned, 4 Conditional, 0 Prohibited |
| 12 | `plans` | 1 | v1.0 Final, sealed 2026-05-15 |
| 13 | `interview_records` | 1 | Conducted 2026-05-08; 6 feedback items |
| 14 | `signoffs` | 4 | Compliance, Risk, InfoSec, Data Protection (see §6.2) |
| 15 | `audit_trail` | 12 | Spanning Phase 1–3; mix of AI / consultant executors |
| 16 | `skill_versions` (engagement-touching) | 7 | Newly inserted for this engagement's audit trail |

Total engagement-layer rows inserted (excluding skill_versions): **84** across 14 tables.

---

## 4. Use Case Verdict matrix

| UC | Title | Tool | Verdict | Key rationale |
|---|---|---|---|---|
| UC-001 | Summarise Datasite deal docs for kickoff | LibreChat | **Conditional** | DS-03/DS-04 risk → through Proxy with deal-scoped MCP allowlist + hidden-tab pre-processing; L4 if DS-04 triggers (R-002, R-007, R-009). |
| UC-002 | Market-move commentary on portfolio company | LibreChat | **Sanctioned** | DS-01 + DS-02 only; standard Pattern 1 path; L2 anonymisation sufficient (R-004). |
| UC-003 | Draft outgoing client email touching MNPI | Cherry Studio | **Conditional** | DS-04. All four detection layers active + L4 by Deal Captain or above + reversal-map escrow + client-extension Vocabulary. Without any one of these the verdict flips to Prohibited (R-003, R-010). |
| UC-004 | First-pass valuation commentary | LibreChat | **Conditional** | DS-04-equivalent during live deal. Sanitise hidden tabs (AUP) + L4 + Proxy anonymisation of target (R-007, R-004). |
| UC-005 | Summarise client meeting notes for handover | LibreChat | **Conditional** | DS-03. L2 entity anonymisation + client-extension Vocabulary + L4 review (R-004). |
| UC-006 | Compare engagement-letter drafts | Cherry Studio | **Sanctioned** | DS-03 but non-MNPI; standing pipeline controls suffice. |

**Verdict enum note.** The DB CHECK constraint on `use_case_verdicts.verdict` is `Sanctioned / Conditional / Prohibited`. The brief used the older terminology (`Cleared / Cleared-with-controls / Blocked`); mapping applied verbatim: Cleared → Sanctioned, Cleared-with-controls → Conditional, Blocked → Prohibited.

No Prohibited verdicts in this engagement. UC-003 is the highest-care decision and binds the firm to the L3+L4+escrow+client-vocab bundle as a single all-or-nothing condition.

---

## 5. Risk → Mitigation → Verdict cohesion (sample)

To demonstrate the data is coherent end-to-end, here is the chain anchored at **AL-MNPI-IN-DRAFTS**:

```
AL-MNPI-IN-DRAFTS (Vector C — compliance/contractual)
   │
   ├── Tangible Analogue: "Pre-deal commentary in research draft circulating internally" (FS, Mid)
   │
   └── client_analogue_sets row #4
         │
         ├── R-003 "MNPI references in AI-drafted client commentary leaving the firm" (likelihood M, impact H)
         │     ├── S-DETECTION-STACK-L1-L4  (L1+L2+L3 enabled, threshold high)
         │     ├── S-HUMAN-REVIEW-L4         (Deal Captain or above, 15-min SLA)
         │     ├── S-REVERSAL-MAP-ESCROW     (dual-key CISO + DPO)
         │     └── S-VOCAB-CLIENT-EXTENSION  (Project Phoenix, Project Indigo)
         │
         └── R-010 "Reversal-map escrow loss locks the firm out" (likelihood L, impact H)
               ├── S-REVERSAL-MAP-ESCROW    (DR drill cadence + key rotation)
               └── S-22-THIRD-PARTY-REVIEW  (annual Big Four audit)
   │
   └── feeds into UC-003 Verdict: Conditional
         rationale_chain references R-003, R-010, and all four S-IDs above
```

A similar chain holds for each AL-ID. The DS-04 row in `engagements_data_classes` references UC-003 in `permitted_use_cases` reinforcing the picture.

---

## 6. Notable judgement calls

### 6.1 Verdict-enum mismatch with brief

Brief said `Cleared / Cleared-with-controls / Blocked`. The DB CHECK constraint is `Sanctioned / Conditional / Prohibited`. Used the DB enum. Worth confirming the methodology's canonical terminology — `CONTEXT.md` references "Verdict" but does not currently fix the three-value vocabulary. **Recommended:** lock the methodology terminology in CONTEXT.md to match the DB enum or vice versa before any portal renders this column.

### 6.2 `signoffs.signed_at` is NOT NULL

The brief specified two open clearances (Legal, Internal Audit) with `signed_at = NULL`. The DB schema rejects this — `signed_at` is `NOT NULL`. Resolved by inserting only the 4 signed Gate-Keeper rows (Compliance, Risk, InfoSec, Data Protection) and documenting the two pending clearances in:

1. `engagements.notes` — narrates that Legal and Internal Audit are intentionally absent
2. `plans.rendered_markdown` §7 — explicit "AI Adoption Clearance therefore not yet complete"
3. `interview_records.feedback_items` — FB-003 (Legal Anthropic-sub-processor wording, status `accepted`) and FB-006 (Internal Audit retention period, status `open`)

**Recommended:** consider relaxing `signoffs.signed_at` to nullable so the table can capture in-flight clearance state. Today the table only models the *signed* state, not the pre-signature workflow.

### 6.3 `obligations.action` does not include "Author"

The brief mentioned `Amend / Retire / Author`. DB enum is `Satisfy / Amend / Renegotiate / Retire / Accept`. Used `Amend` for both authorship and amendment cases; used `Renegotiate` for the client-NDA case (more accurate than `Amend` for a contract with another party); used `Satisfy` for purely-evidenced regulatory obligations.

### 6.4 `obligations.source_reg_id` always NULL

`regulations` (Tier 3) is empty per Wave 2a spec. Two rows carry the disclaimer "(Draft pending regulations population — see schema-overview §6.1)" inside `obligation_text`. The remaining three rows are Contractual / Internal Policy which would not have a `source_reg_id` regardless.

### 6.5 `risk_registers` likelihood/impact uses single letters

The brief example used "Low/Medium/High" but the CHECK constraint requires single-letter values `H/M/L`. Used the single letters for `likelihood` and `impact`, and used a longer descriptor in `raw_risk_score` (`High`/`Medium`).

### 6.6 Determined UUIDs for entity-level rows

Used deterministic UUID patterns (`aaaaaaaa-fc01-…`, `ccccccc1-0000-…`, `ddddddd1-0000-…`, `eeeeeee1-0000-…`, `bbbbbbbb-0001-…`) for the engagement, use cases, risks, plan, and skill versions. This makes later cross-references and Carl's navigation simpler than fully-random UUIDs.

### 6.7 No `Prohibited` verdicts

The Use Case selection deliberately avoids a Prohibited outcome at v1.0 of the Plan — even UC-003 (MNPI email drafting) is kept Conditional under a tight control bundle, because that is the more interesting test case for the data model (a verdict chained to a four-control package). If Carl wants to demonstrate the Prohibited state for completeness, the cleanest addition is a hypothetical UC-007 "Use AI to summarise FCA investigation correspondence" anchored to DS-04 with no offsetting controls.

### 6.8 Two DS-04 rows in the Data Sensitivity Matrix

DS-04 is referenced twice: once for "Project Phoenix MNPI materials" (permitted only in UC-003 under conditions) and once for "Valuation models for live deals" (permitted only in UC-004). This reflects the operational reality that DS-04 is not a single inventory entry but a *classification* applied to multiple data inventory entries. The matrix supports this naturally.

### 6.9 Validation feedback intentionally mixed (resolved / accepted / open)

The validation interview includes 4 resolved items, 1 accepted (driving Legal clearance hold), and 1 open (Internal Audit retention period). This gives Carl a realistic view of the working session output — not every feedback item lands clean at Plan seal.

### 6.10 Audit trail spans both AI and consultant executors

The 12 audit_trail rows alternate between AI skill executions (extract, derive, generate, select, build, compute, assemble) and consultant calibration steps. This mirrors the methodology's posture that AI proposes, the consultant disposes — and provides Carl a visible breadcrumb trail of decisions.

---

## 7. Things that failed or were skipped

- **Two clearance rows skipped.** Legal and Internal Audit signoffs rows not inserted because `signed_at` is NOT NULL; documented as pending in three other locations (see §6.2).
- **Brief verdict / action terminology rewritten to match DB CHECKs** (see §6.1 and §6.3).
- **No `regulations` rows referenced** because that table is empty per Wave 2a spec (see §6.4).
- **No DDL changes were made** — every INSERT respects the existing schema. Two recommendations for schema relaxation are surfaced in §6.1, §6.2.

---

## 8. Advisor findings

- **Security.** 27 ERROR-level `rls_disabled_in_public` findings — identical set to the baseline documented in `specs/schema-overview.md §7.1`. No new issues introduced by this engagement seed.
- **Performance.** Not re-run; the seeded volume is small (84 engagement-layer rows) and unlikely to shift the performance posture meaningfully.

---

## 9. What to pay attention to when reviewing

1. **Cohesion check.** Trace `AL-MNPI-IN-DRAFTS → R-003 → 4 mitigations → DS-04 row → UC-003 Conditional verdict → Plan §5 → validation FB-001 → signoff Compliance condition`. The chain should hold without gaps. (Worked example in §5.)
2. **Verdict terminology mismatch** between brief and DB (§6.1). Lock the canonical vocabulary in CONTEXT.md before any portal renders the verdict column.
3. **`signoffs.signed_at` NOT NULL constraint** (§6.2). Recommend relaxing to nullable; today the table only models post-signature state.
4. **`obligations.action` does not include "Author"** (§6.3). Decide whether to extend the enum.
5. **`engagement_snapshots.snapshot` JSONB envelope** at v1.0. Worth eyeballing the structure to confirm the keys you expect are present (`engagement`, `client_profile`, `fsp_confirmation`, `in_scope_tools`, `vocabulary_subset`, `use_case_inventory_ids`, `data_classes_in_use`, `lock_rationale`).
6. **The `Boot Camp Bespoke` SKU and the `Mid` Firm-Size Profile.** Both pass the CHECK constraints; both are the canonical FSP archetypes.
7. **DS-04 appearing twice in the Data Sensitivity Matrix** (§6.8). Confirm this is desired behaviour — the matrix (the `engagements_data_classes` table) maps `data_inventory_entry → class_id`, not the other way round.
8. **Single `S-22-THIRD-PARTY-REVIEW` invocation.** It appears once (on R-010 only). If you expected it elsewhere — e.g. on R-003 — flag for adjustment.
9. **The validation interview's open feedback item (FB-006 — 84-month retention)** is intentionally left as `status: open` to demonstrate that not every Phase-3 input resolves before Plan seal.

---

## 10. Out of scope of this wave

- Methodology Portal (Wave 2b).
- Industry-specific Data Class extensions (DS-FS-06 MNPI etc.) — pending FSP-specific signoff.
- `regulations` Tier-3 seed — Carl populates by jurisdiction.
- RLS policy authorship (deferred per `schema-overview §7.1`).
