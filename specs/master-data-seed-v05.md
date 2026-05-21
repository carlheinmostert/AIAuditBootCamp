# Master-data seed v0.5-draft

**Date:** 2026-05-20
**Methodology version stamped on every row:** `0.5-draft`
**Database project:** Supabase `nyetowbhkdchxkpalpmy`
**Source documents:** `CONTEXT.md` (canonical glossary), `specs/reference-architecture-a.md`, `specs/capability-catalogue.md`, `specs/schema-overview.md`.

This document records the first material seeding of the AI Audit Boot Camp master-data tables — Wave 2a. It is the human-readable companion to the INSERTs executed against the database. Tier 3 (`regulations`, originally `regulations_library`) is deliberately empty pending Carl's jurisdictional input.

> **Note (2026-05-20):** This document was written before the data-layer rename wave (migrations 030-047). Table names below reflect the *current* names; ID prefixes for Solutions are now `S-*` (migrated from `M-*` in migration 047). The methodology prose ("Canonical Mitigation", "Solutions Inventory") is unchanged — only the database nouns moved. See [rename-migration-v06.md](rename-migration-v06.md).

---

## 1. Summary of what was seeded

| # | Table | Tier | Rows | Source / shape |
|---|---|---|---|---|
| 1 | `solution_maturity_levels` | 1 | 4 | M1–M4 ladder per CONTEXT.md §250 |
| 2 | `data_classes` | 1 | 5 | DS-01 … DS-05 universal spine |
| 3 | `tools` | 1 | 10 | 4 candidates + 6 anti-candidates from capability catalogue §7.1/§7.2 |
| 4 | `risk_classes` | 1 | 8 | Risk classes synthesised from the three-vector risk model |
| 5 | `tangible_analogues` | 1 | 17 | 2–3 per AL-ID; tagged by industry / band / regulatory status / stack / pattern |
| 6 | `solutions` | 2 | 13 | Canonical Mitigation set extracted from Architecture A v0.4 + methodology (S-* IDs) |
| 7 | `vocabulary_patterns` | 2 | 10 | L1 regex × 6, L2 entity × 3, L3 entity × 1 — all `generic` |
| 8 | `use_case_templates` | 2 | 10 | FS × 5, Legal × 5 |
| 9 | `regulations` | 3 | **0** | Intentionally empty — Carl populates by jurisdiction |

Total master-data rows inserted: **77**.

---

## 2. Tier 1 — confident seeding

### 2.1 `solution_maturity_levels` (4 rows)

Direct transcription of the M1–M4 promotion ladder from CONTEXT.md §250 (renamed and expanded — original CONTEXT lists three states; the schema and methodology now use four). Criteria phrased so they are operationally checkable.

### 2.2 `data_classes` (5 rows)

The five-row universal spine (DS-01 … DS-05). Industry extensions (FS DS-06 MNPI, DS-07 AML-Restricted, DS-10 Counterparty-Confidential as referenced in capability catalogue §2 G7) are **not** seeded here — they are industry-specific and belong in a later wave once the FS extension is signed off.

`default_handling` is JSONB carrying the per-class anonymisation / human-review / audit-cadence defaults. The DS-04 row carries `"policy": "L4_required"` to signal the mandatory L4 checkpoint per capability G6.

### 2.3 `tools` (10 rows)

Four candidates from capability-catalogue §7.1 (LibreChat, Cherry Studio, Open WebUI, TypingMind Custom) and six anti-candidates from §7.2 (Claude Desktop Chat, Claude Desktop Cowork, claude.ai web, ChatGPT consumer, Microsoft Copilot, Google Gemini).

**Constraint encountered.** `candidate_or_anti_candidate` is CHECK-constrained to `'candidate'` / `'anti_candidate'` (underscore, not hyphen). First insert failed with the hyphenated value; re-run succeeded.

### 2.4 `risk_classes` (8 rows)

| AL-ID | Risk class | Title |
|---|---|---|
| AL-AGENT-OVERPRIVILEGE | Vector A | Agent tool calls reach more data than the user intended |
| AL-CALENDAR-OVER-SHARE | Vector A | Calendar information over-disclosure |
| AL-CLIENT-DATA-IN-PROMPT | Vector A | Client-identifying material in free-text prompts |
| AL-EMAIL-CONTEXT-LEAK | Vector A | Email content leaking client identifiers to AI provider |
| AL-FILE-UPLOAD-CONTAMINATION | Vector A | File upload containing sensitive metadata or hidden content |
| AL-MNPI-IN-DRAFTS | Vector C | MNPI inadvertently included in AI-assisted drafts |
| AL-MODEL-MEMORISATION | Vector B | LLM retains and surfaces training-data fragments to other customers |
| AL-PRIVILEGED-COMMS-EXPOSURE | Vector C | Attorney-client privileged content sent to third-party AI |

Risk classes mapped to the three-vector model (Vector A storage+breach, Vector B training contamination, Vector C compliance/contractual) per project memory `project_risk_model_three_vectors`. Six rows are Vector A, two are Vector C, one is Vector B — reflecting the methodology's emphasis on the operational/contractual surfaces where the firm has actual leverage.

**Example row (verbatim from DB):**
> **AL-CALENDAR-OVER-SHARE** — *Vector A — storage+breach* — "Calendar information over-disclosure": Calendar metadata (attendees, subjects, locations) shared with third parties via integrations reveals client engagement patterns, deal activity, and counterparty relationships. The integration surface is broader than the apparent feature: a meeting subject can disclose MNPI or matter identity without any document attachment.

### 2.5 `tangible_analogues` (17 rows)

Two to three Tangible Analogues per AL-ID; total 17. Tags follow the agreed schema (`industry`, `firm_size_band`, `regulatory_status`, `tech_stack_signals`, `operational_pattern`).

**Example row (verbatim from DB):**
> **AL-CALENDAR-OVER-SHARE → "Outlook calendar shared with external scheduling tool"** — Microsoft 365 calendar subscribed by a third-party scheduling assistant (Calendly-class) discloses meeting subjects and attendee lists. The firm has already accepted this exposure; an AI-tool calendar integration is the same exposure class.
> Tags: `{industry: ["Both"], firm_size_band: ["Small","SME","Mid","Enterprise"], regulatory_status: ["MNPI-relevant","privilege-relevant"], tech_stack_signals: ["microsoft-365"], operational_pattern: ["calendar-sharing"]}`

**Distribution.**
- AL-CALENDAR-OVER-SHARE: 3 (Outlook + Google Calendar + CRM integration)
- AL-EMAIL-CONTEXT-LEAK: 2
- AL-CLIENT-DATA-IN-PROMPT: 2
- AL-MODEL-MEMORISATION: 2
- AL-AGENT-OVERPRIVILEGE: 2
- AL-MNPI-IN-DRAFTS: 2
- AL-PRIVILEGED-COMMS-EXPOSURE: 2
- AL-FILE-UPLOAD-CONTAMINATION: 2

---

## 3. Tier 2 — draft seeding (pending Carl review)

### 3.1 `solutions` (13 rows)

All rows seeded at maturity `M1` (Draft) — appropriate posture for first materialisation since none has yet been evidenced in an engagement.

| S-ID | Category | Min tier | Cost |
|---|---|---|---|
| S-22-THIRD-PARTY-REVIEW | Contractual | Pilot | L |
| S-ANON-PROXY-ENTERPRISE | Technical | Enterprise | H |
| S-ANON-PROXY-PILOT | Technical | Pilot | M |
| S-ANON-PROXY-SOLO | Technical | Solo | L |
| S-AUDIT-AGGREGATION | Audit | Pilot | M |
| S-AUP-AMEND | Policy | Solo | L |
| S-BYPASS-CONTROL-DEVICE-POLICY | Technical | Enterprise | M |
| S-BYPASS-CONTROL-STANDING-ORDER | Policy | Solo | L |
| S-DETECTION-STACK-L1-L4 | Technical | Solo | M |
| S-HUMAN-REVIEW-L4 | Supervision | Solo | L |
| S-MCP-GATEWAY-ALLOWLIST | Technical | Pilot | L |
| S-REVERSAL-MAP-ESCROW | Technical | Pilot | M |
| S-VOCAB-CLIENT-EXTENSION | Data | Solo | L |

(IDs migrated from `M-*` to `S-*` in migration 047 alongside the column rename `m_id` → `s_id`. The originally-seeded data is unchanged — only the prefix moved.)

**Example row (verbatim from DB):**
> **S-ANON-PROXY-PILOT** — Category *Technical* — Min tier *Pilot* — Maturity *M1* — Cost *M*:
> *Description:* Self-hosted Proxy realising G1–G10 at Pilot Profile; Grepture-class reference implementation. L3 activated for high-stakes classes; escrow for DS-04 reversal maps.
> *Implementation Pattern:* Deploy a self-hosted Anonymisation Proxy in front of the LLM provider; integrate Chat Frontend (LibreChat-class) through the Proxy as the single chokepoint; configure Vocabulary Service centrally; enable L3 detection for DS-04 traffic on an isolated local model; mirror DS-04 reversal maps to escrow with full audit; integrate audit log into firm SIEM.
> *Risks mitigated:* AL-CLIENT-DATA-IN-PROMPT, AL-EMAIL-CONTEXT-LEAK, AL-MNPI-IN-DRAFTS, AL-FILE-UPLOAD-CONTAMINATION, AL-PRIVILEGED-COMMS-EXPOSURE

**Constraint encountered.** `category` CHECK on `{Data,Policy,Supervision,Audit,Technical,Contractual}`; `cost_effort` CHECK on `{L,M,H,NULL}`. Both honoured.

### 3.2 `vocabulary_patterns` (10 rows)

L1 regex × 6 (email, UK phone, IBAN, credit card, UK NINO, US SSN); L2 entity × 3 (PERSON, ORG, LOC); L3 entity × 1 (MNPI phrases on isolated local model).

**Constraint encountered.** `layer` CHECK on `{L1,L2,L3}` (no L4 — L4 is the user-facing checkpoint, not a vocabulary layer). `generic_or_client` CHECK on `{generic,client}`. All rows are `generic`; client-specific patterns will be added during Phase 1 of engagements.

### 3.3 `use_case_templates` (10 rows)

Five FS templates + five Legal templates per spec. Soft-reference arrays (`typical_data_classes`, `typical_risks`, `typical_mitigations`) link to the rows seeded above.

| Template ID | Industry | Title |
|---|---|---|
| UCT-FS-MARKET-COMMENTARY | FS | Draft commentary on a market move |
| UCT-FS-RESEARCH-NOTE-DRAFT | FS | Draft initial research note from public sources |
| UCT-FS-13F-COMMENTARY | FS | Commentary on a filed 13F |
| UCT-FS-CLIENT-MEETING-SUMMARY | FS | Summarise client meeting notes (high care) |
| UCT-FS-EMAIL-DRAFT | FS | Draft outgoing client email |
| UCT-LEGAL-DISCOVERY-SUMMARY | Legal | Summarise discovery materials (high care) |
| UCT-LEGAL-CLIENT-MEMO-DRAFT | Legal | Draft client memo from background materials |
| UCT-LEGAL-CONTRACT-COMPARE | Legal | Compare two contract versions |
| UCT-LEGAL-DEAL-TERMS-EXTRACT | Legal | Extract deal terms from agreements |
| UCT-LEGAL-RESEARCH-QUERY | Legal | Legal research query draft |

---

## 4. Tier 3 — not seeded

`regulations` left empty per spec. Carl will populate by jurisdiction and regulator (FCA, SEC, EU AI Act, GDPR/UK GDPR, SRA, ABA, etc.) once the jurisdictional structure is agreed. The performance advisor surfaces `unused_index` INFO entries on the table's indexes — expected; they will resolve once rows are present.

---

## 5. Items flagged for Carl's review

1. **Maturity defaults.** Every `solutions` row is M1 (Draft). Some (S-AUP-AMEND, S-BYPASS-CONTROL-STANDING-ORDER, S-VOCAB-CLIENT-EXTENSION) could reasonably already be M2 if Carl considers any prior engagement experience as "evidenced". Quick scan; reclassify if appropriate.
2. **Risk class wording on risk_classes.** Used the three-vector model labels (`Vector A — storage+breach`, `Vector B — training contamination`, `Vector C — compliance/contractual`). If the methodology wants a different taxonomy at this level (e.g., G1–G10 capability anchors), refactor before any engagement freezes a snapshot.
3. **Tangible analogue tag schema.** Used the exact schema from the spec. Two values appear that may need vocabulary control: `regulatory_status: "general"` (used where none of MNPI/privilege/GDPR/AML applies) and `industry: "Both"` (for analogues that apply equally to FS and Legal). Worth flagging as the controlled vocabulary if a portal selector ever drives off these.
4. **In-Scope Tool anti-candidate framing.** Anti-candidates appear in `tools` per CONTEXT.md §340 ("Out-of-Scope Tools (v1)"). If Carl prefers a separate `out_of_scope_tools` table for hygiene, surface that now before any FK rot.
5. **Solutions granularity.** Currently 13 rows; some (S-DETECTION-STACK-L1-L4) bundle four sub-capabilities into one row. If finer granularity is wanted (one per detection layer), this is the moment.
6. **Use case template count.** Spec asked for 8–10; delivered 10. FS templates lean drafting-heavy; if Carl wants more variety (e.g., compliance-officer-side use cases — surveillance, screening, SAR drafting) call out which to add.

---

## 6. INSERT failures

One failure encountered and resolved:

- `tools` (then named `in_scope_tools_catalogue`) first batch failed on the `candidate_chk` CHECK constraint because the spec used `anti-candidate` (hyphen) where the DB requires `anti_candidate` (underscore). Re-run succeeded.

No other failures.

---

## 7. Advisor findings

- **Security.** 27 ERROR-level `rls_disabled_in_public` findings — identical set to the baseline documented in `specs/schema-overview.md §7.1`. No new issues introduced by this seeding wave.
- **Performance.** `unused_index` INFO entries on the newly-indexed columns of the seeded tables (and on `regulations` since it has zero rows). Expected; will resolve once query traffic and Tier-3 rows arrive.

---

## 8. Not in scope of this wave

- The Methodology Portal (Wave 2b).
- Engagement-layer tables (`engagements`, `client_profiles`, `engagement_snapshots`, all derivatives) — Wave 3.
- Industry-specific Data Class extensions (DS-FS-06 MNPI etc.) — pending FSP-specific signoff.
- Client-specific Vocabulary entries — added per engagement in Phase 1.
- `regulations` — Tier 3, awaiting Carl's jurisdictional structuring.
