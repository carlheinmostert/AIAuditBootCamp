# Database Schema Overview — AI Audit Boot Camp methodology

**Version:** v0.2 (2026-05-20)
**Status:** Reflects migrations 001-049 against project `nyetowbhkdchxkpalpmy`. v0.2 captures the data-layer rename wave (migrations 030-049) which renamed 13 tables, renamed three columns (`m_id` → `s_id`, `mapped_m_ids` → `mapped_s_ids`), migrated the Solutions ID prefix from `M-*` to `S-*`, and synchronised constraint names, index names, and table comments to the new vocabulary. Methodology prose terminology ("Canonical Mitigation", "Solutions Inventory", "Analogue Library") is unchanged — only the data nouns and ID prefixes moved.
**Companion documents:** [CONTEXT.md](../CONTEXT.md) (canonical entity glossary), [reference-architecture-a.md](reference-architecture-a.md), [capability-catalogue.md](capability-catalogue.md), [rename-migration-v06.md](rename-migration-v06.md).

---

## 1. Purpose

This document is the narrative companion to the SQL migrations. The migrations are authoritative for column-level detail; this overview gives an at-a-glance map of which tables exist, why they exist, and how they relate, so a reader can navigate the database without diffing 28 migration files.

Every table in the schema follows the same shape conventions:

- **Provenance.** Every row carries a `methodology_version` text column referencing `methodology_versions(version)`. Nothing is unversioned.
- **Timestamps.** Every table has `created_at` and `updated_at` (`timestamptz NOT NULL DEFAULT now()`), with a shared `set_updated_at()` BEFORE-UPDATE trigger defined once in migration 001 and attached per-table thereafter.
- **Keys.** Methodology-stable text identifiers are used as primary keys where CONTEXT.md uses them (`al_id`, `s_id`, `class_id`, `template_id`, `pattern_id`, `tool_id`, `reg_id`, `level_id`); otherwise `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`. Note: `s_id` was renamed from `m_id` in migration 043 alongside the M-* → S-* prefix migration (047). The `AL-*` analogue prefix is unchanged.
- **Foreign keys.** `ON DELETE CASCADE` for parent-child engagement structure (e.g. `tangible_analogues` → `risk_classes`, all engagement derivatives → `engagements`). `ON DELETE RESTRICT` for reference data (e.g. `risk_registers_solutions.s_id` → `solutions`, every `methodology_version` FK) so master data cannot be deleted out from under in-flight engagements. The `risk_registers_solutions.s_id` FK additionally carries `ON UPDATE CASCADE` (added in migration 047) so future S-ID renames propagate.
- **JSONB** for flexible structured fields (tags, snapshot envelopes, calibration, rationale chains, attendees, feedback). Every JSONB column we may filter against has a GIN index.
- **Indexes** on every foreign-key column and every heavy-filter column (status, category, layer, etc.).
- **Comments** on every table and every non-obvious column.
- **No RLS.** Single-tenant developer project as of 2026-05-20; RLS is deferred. See §6.

---

## 2. Layers at a glance

The schema is partitioned into three layers, each serving a distinct durability and edit-cadence contract.

| Layer | Edit cadence | Lifecycle | Tables |
|---|---|---|---|
| **Master** | Methodology release | Rare; promoted via the Solution Maturity ladder | 12 tables — methodology versioning + risk_classes / solutions / vocabulary_patterns / regulations / tools / data_classes / use_case_templates / solution_maturity_levels |
| **Engagement** | Per Client | Engagement-scoped; frozen at Plan seal | 13 tables — engagements, profiles, snapshots, all derivatives |
| **Audit** | Continuous | Append-only | 2 tables — `audit_trail` + `master_data_versions` (treated as ledger) |

Total: 27 tables. Wave A foundation (`methodology_versions`, `skill_versions`, `master_data_versions`) is shared between Master and Audit; this overview groups the version anchors with Master for navigation purposes.

---

## 3. Master layer (12 tables)

The methodology's reusable IP. Versioned, industry-aware, tool-aware. Each row is referenced — never copied — into engagements via `methodology_version` plus appropriate stable IDs.

| # | Table | Role (one line) | PK | Key FKs | CONTEXT.md anchor |
|---|---|---|---|---|---|
| 1 | `methodology_versions` | Top-level version stamp; FK target of every other row. | `version` (text) | self-ref `supersedes` | "Engagement Snapshot", "Living Inventory" |
| 2 | `skill_versions` | Prompt+model+hash provenance for every automated skill that produces or transforms data. | `id` (uuid) | `methodology_version` | (Audit trail; supports replay) |
| 3 | `master_data_versions` | Snapshot ledger of master-data table state; pins a table to a moment with a content_hash. | `id` (uuid) | `methodology_version` | "Living Inventory + Engagement Snapshot model" |
| 4 | `risk_classes` | Layer 1 analogue model — pre-built catalog of AI Risk classes. (Methodology prose: Analogue Library.) | `al_id` (text) | `methodology_version` | "Analogue Library" |
| 5 | `tangible_analogues` | Candidate already-accepted Risks per AL row, with filter tags. | `id` (uuid) | `al_id`, `methodology_version` | "Analogue Library" / "Risk" |
| 6 | `solution_maturity_levels` | M1-M4 promotion ladder for Solutions (Mitigation role). | `level_id` (text) | `methodology_version` | "Mitigation Maturity" |
| 7 | `solutions` | Universal curated catalog of Solutions (methodology prose: Canonical Mitigations). | `s_id` (text) | `maturity_level`, `methodology_version` | "Solutions Inventory", "Canonical Mitigation" |
| 8 | `regulations` | Catalog of External Regulations bearing on AI use. | `reg_id` (text) | `methodology_version` | "Obligation" (External Regulation) |
| 9 | `vocabulary_patterns` | Detection patterns owned by the Anonymisation Proxy. | `pattern_id` (text) | `methodology_version` | reference-architecture-a.md §2.3 |
| 10 | `tools` | In-Scope + anti-candidate AI Tools the methodology reasons about. | `tool_id` (text) | `methodology_version` | "In-Scope Tool" / "Out-of-Scope Tools" |
| 11 | `data_classes` | Universal spine + industry extensions for the Data Sensitivity Matrix. | `class_id` (text) | `methodology_version` | "Data Sensitivity Matrix" |
| 12 | `use_case_templates` | Pre-built per-industry Use Case Catalog rows. | `template_id` (text) | `methodology_version` | "Use Case Inventory" |

**Soft references.** Several master tables carry `text[]` arrays of foreign IDs (e.g. `solutions.risks_mitigated` carries AL-IDs; `use_case_templates.typical_mitigations` carries S-IDs). These are deliberately *not* enforced foreign keys — a Solution can in theory list an AL-ID that has not yet been admitted to the Library on a draft methodology version. Enforcing them would force lockstep ordering of master-data inserts. Soft references with GIN indexes on the arrays give us the query patterns without the rigidity. The `typical_mitigations` column name is retained because methodology prose continues to use "Mitigation" as the *role* a Solution plays against a Risk; the data noun is `solutions`/`S-`, the role is "Mitigation".

---

## 4. Engagement layer (13 tables)

Per-Client artefacts. Every row is `ON DELETE CASCADE` from `engagements`, which is the engagement-scoped root. Engagement snapshots freeze the master-data references at Plan seal.

### 4.1 Engagement root + profile (3 tables)

| # | Table | Role (one line) | PK | Key FKs | CONTEXT.md anchor |
|---|---|---|---|---|---|
| 13 | `engagements` | The fixed-price effort that produces The Plan; root of every Client subgraph. | `id` (uuid) | `methodology_version` | "Engagement", "Boot Camp Bespoke", "Boot Camp Essentials" |
| 14 | `client_profiles` | Per-engagement structured Client landscape; one-to-one with `engagements`. | `id` (uuid) | `engagement_id` (UNIQUE), `methodology_version` | "Client Profile", "Diligence Pack" |
| 15 | `engagement_snapshots` | Frozen JSONB envelope of every methodology artefact referenced at lock time. | `id` (uuid) | `engagement_id` (UNIQUE), `methodology_version` | "Engagement Snapshot" |

`engagements.sku` is constrained to `Boot Camp Bespoke` / `Boot Camp Essentials`; `firm_size_profile` is constrained to the six values from CONTEXT.md "Firm-Size Profile".

### 4.2 Engagement derivatives (10 tables)

| # | Table | Role (one line) | PK | Key FKs | CONTEXT.md anchor |
|---|---|---|---|---|---|
| 16 | `client_analogue_sets` | Layer 2 analogue model — per-Client subset of Library analogues plus client-specific additions. | `id` (uuid) | `engagement_id`, `al_id`, `methodology_version`; UNIQUE(engagement_id, al_id) | "Client Analogue Set" |
| 17 | `use_case_inventories` | Per-engagement Use Case catalog (25-40 rows typical). | `id` (uuid) | `engagement_id`, `template_id`, `in_scope_tool_id`, `methodology_version`; UNIQUE(engagement_id, use_case_id) | "Use Case Inventory" |
| 18 | `risk_registers` | Per-engagement Risk Register rows; each anchored to one AL-ID and optionally one Tangible Analogue. | `id` (uuid) | `engagement_id`, `source_al_id`, `source_tangible_id`, `methodology_version`; UNIQUE(engagement_id, risk_id) | "Risk Register" |
| 19 | `risk_registers_solutions` | Many-to-many junction Risk → Solution (in its Mitigation role); carries per-engagement calibration. | `id` (uuid) | `risk_register_id`, `s_id`, `methodology_version`; UNIQUE(risk_register_id, s_id) | "Canonical Mitigation" |
| 20 | `obligations` | The Obligations Mapping artifact (user-facing "Regulatory Mapping"); three source types, five action verbs. | `id` (uuid) | `engagement_id`, `source_reg_id` (nullable), `methodology_version` | "Obligation", "Obligations Mapping" |
| 21 | `engagements_data_classes` | Per-engagement assignment of Client data-inventory entries to Data Classes (methodology prose: Data Sensitivity Matrix). | `id` (uuid) | `engagement_id`, `data_class_id`, `methodology_version` | "Data Sensitivity Matrix" |
| 22 | `pipeline_specs` | Per-engagement Anonymisation Pipeline / Architecture A spec; one-to-one with `engagements`. | `id` (uuid) | `engagement_id` (UNIQUE), `methodology_version` | "Reference Architecture"; reference-architecture-a.md §2-§3 |
| 23 | `use_case_verdicts` | Per Use Case verdict; one-to-one with `use_case_inventories`. | `id` (uuid) | `use_case_inventory_id` (UNIQUE), `methodology_version` | "Verdict" |
| 24 | `plans` | The Plan / Handover Document; one-to-one with `engagements`. | `id` (uuid) | `engagement_id` (UNIQUE), `methodology_version` | "The Plan", "Handover Document" |
| 25 | `interview_records` | Records of validation working sessions (Week 1 and beyond). | `id` (uuid) | `engagement_id`, `plan_document_id`, `methodology_version` | "Client Analogue Set" (Validation Interview), "Firm-Size Profile" (Solo variant) |
| 26 | `signoffs` | Per Gate-Keeper sign-off rows (methodology prose: Clearance Records) that together constitute AI Adoption Clearance. | `id` (uuid) | `engagement_id`, `plan_document_id`, `methodology_version`; UNIQUE(plan_document_id, gate_keeper_function, signatory_name) | "AI Adoption Clearance", "Gate-Keepers" |

**Cardinality summary.** `client_profiles`, `engagement_snapshots`, `pipeline_specs`, `plans`, and `use_case_verdicts` are 1-to-1 within their owning entity (enforced via UNIQUE on the FK). Everything else is 1-to-many or many-to-many.

---

## 5. Audit layer (1 table; ledger semantics shared with `master_data_versions`)

| # | Table | Role (one line) | PK | Key FKs | CONTEXT.md anchor |
|---|---|---|---|---|---|
| 27 | `audit_trail` | Append-only log of every skill execution against the database. Triple-pinned to engagement (nullable), skill_version, methodology_version; optionally to a master_data_versions snapshot. | `id` (uuid) | `engagement_id` (nullable), `skill_version_id`, `methodology_version`, `master_data_version_id` (nullable) | reference-architecture-a.md §2.8 Audit Aggregator, §9.3 |

`audit_trail.engagement_id` is nullable because master-data work (curating the Solutions Inventory, ratifying a Mitigation) is not engagement-scoped. `master_data_version_id` is nullable for the same reason: engagement work need not pin a master snapshot if the relevant `methodology_version` already does.

---

## 6. Design judgement calls worth surfacing

### 6.1 Soft references vs hard foreign keys in master data

Decision: text/uuid arrays carrying foreign IDs (`solutions.risks_mitigated`, `use_case_templates.typical_mitigations`, `risk_registers_solutions` via `s_id` already FK'd, etc.) are soft references where they would otherwise force lockstep ordering across master tables — but hard FKs where the relationship is operationally invariant (e.g. `risk_registers.source_al_id`, `risk_registers_solutions.s_id`, `engagements_data_classes.data_class_id`).

Rationale: draft methodology versions need room to evolve master data without forcing every cross-reference to resolve immediately. GIN indexes on the arrays preserve the query patterns. The hard-FK choices reflect operational invariants — you cannot have a Risk Register row without a parent AL-ID; you cannot select a Solution that does not exist.

Worth Carl's review: are any of the current soft references actually invariants that should be promoted to hard FKs? Candidates: `solutions.risks_mitigated`, `obligations.mapped_s_ids`.

### 6.2 `engagement_snapshots.snapshot` as a JSONB envelope

Decision: one denormalised JSONB blob holding the full freeze of every relevant master and engagement-derivative row at Plan seal, rather than dozens of `*_snapshot` shadow tables.

Rationale: the Engagement Snapshot is read-mostly, write-once, and reads are whole-document (rendering the Plan, regulatory audit). A blob keeps the immutable audit anchor in one row, removes drift risk between shadow tables, and the indexed GIN gives us per-key access where needed. The cost is that we cannot easily query *across* snapshots — but methodology refresh comparison is done off-line against the master tables anyway.

Worth Carl's review: do we anticipate needing cross-snapshot analytical queries (e.g. "show every engagement that froze S-MCP-GATEWAY-ALLOWLIST at version 0.4 with calibration X")? If yes, we may want a thin shadow-table layer for the most-queried entities.

### 6.3 `use_case_verdicts` as a separate table

Decision: split `use_case_inventories` (the catalog row) from `use_case_verdicts` (the per-row verdict + rationale chain). One-to-one.

Rationale: the Use Case row is structural and may be edited freely up to Plan seal; the Verdict is the methodology output and carries the rationale chain that the Plan renders. Separating them lets the Verdict carry its own provenance audit without blurring the catalog-vs-decision boundary.

### 6.4 `firm_size_profile` lives on `engagements` only

Decision: only `engagements.firm_size_profile` carries the Profile column; derivative rows do not re-state it.

Rationale: per CONTEXT.md the Firm-Size Profile is locked into the Engagement Snapshot and is engagement-scoped. Re-stating it everywhere risks drift. Reports join through `engagements`.

### 6.5 Maturity is FK'd, not enum'd, on `solutions`

Decision: `solutions.maturity_level` is an `ON DELETE RESTRICT` FK to `solution_maturity_levels`, not a CHECK enum.

Rationale: the M1-M4 ladder is itself methodology IP and may evolve. Keeping it as a table lets us version, describe, and add criteria to maturity levels without an ALTER TABLE.

### 6.6 The trigger function search_path is pinned

Decision: `public.set_updated_at()` is created with `SET search_path = pg_catalog, public` (added in migration 029 in response to the advisor warning).

Rationale: best practice — pin search_path on SECURITY-sensitive functions to avoid hijacking via schema-search-path manipulation.

---

## 7. Deferred design notes

The following decisions are deliberately deferred. Capturing them here so they are not lost.

### 7.1 Row Level Security (RLS)

Currently disabled on all 27 tables (per migration spec — single-tenant dev project). Supabase advisor flags this as 27 ERROR-level findings. **Before this database is exposed to anything beyond the methodology team's own tooling**, RLS must be enabled with policies. The natural posture is:

- **Master tables** (12): read-anyone, write only via service role.
- **Engagement layer** (13) + **audit** (1): scoped per engagement via a tenancy column or via a per-engagement `auth.uid()` mapping table.

The remediation SQL surfaced by the advisor enables RLS without policies — which would block all access. Policies are the next step.

### 7.2 Partitioning

Not implemented at v0.1. Likely candidates if and when volume warrants:

- `audit_trail` — partition by `executed_at` quarterly. Append-only ledger; classic partitioning case.
- `interview_records.feedback_items` JSONB — extract to a separate table if cross-engagement analysis of feedback emerges as a workflow.
- `engagement_snapshots.snapshot` — see §6.2; not a partitioning question, a denormalisation question.

`pg_partman` is available on the project and can be applied non-destructively when needed.

### 7.3 Storage of `plans.rendered_markdown`

Currently a text column. Acceptable for v1; if Plans grow large (multi-megabyte appendices) consider Supabase Storage with a `storage_object_id` column instead, retaining `rendered_markdown` only for short-form rendering.

### 7.4 `audit_trail` immutability

Currently a regular table with an `updated_at` trigger. Append-only semantics are by *convention*, not enforced. Hardening options:

- Drop the `updated_at` column and the BEFORE-UPDATE trigger on this table specifically.
- Add a row-level trigger that rejects UPDATE.
- Move it to a write-only role.

Not done at v0.1 because we may need to backfill rows during initial methodology population.

### 7.5 Generated TypeScript types

Supabase's `generate_typescript_types` tool can produce client-typed bindings from this schema. Worth wiring into the methodology portal build pipeline when that work resumes.

### 7.6 Master-data content hashing

`master_data_versions.content_hash` is currently free-text. Convention to be decided: SHA-256 of a canonical JSON serialisation of the relevant table contents at snapshot time, sorted lexicographically by PK. To be specified before wave 2 seeding.

---

## 8. Migration inventory

The schema is materialised by migrations `001`-`049` in `mcp__0763488b-d2f4-41a8-86c0-b88041303b03__apply_migration` on project `nyetowbhkdchxkpalpmy`:

| Migration | Purpose |
|---|---|
| 001 | `set_updated_at()` trigger function |
| 002 | `methodology_versions` |
| 003 | `skill_versions` |
| 004 | `master_data_versions` |
| 005 | `analogue_library` (renamed to `risk_classes` in 030) |
| 006 | `tangible_analogues` |
| 007 | `mitigation_maturity_levels` (renamed to `solution_maturity_levels` in 036) |
| 008 | `solutions_inventory` (renamed to `solutions` in 031) |
| 009 | `regulations_library` (renamed to `regulations` in 032) |
| 010 | `vocabulary_library` (renamed to `vocabulary_patterns` in 033) |
| 011 | `in_scope_tools_catalogue` (renamed to `tools` in 034) |
| 012 | `data_classes_library` (renamed to `data_classes` in 035) |
| 013 | `use_case_templates` |
| 014 | `engagements` |
| 015 | `client_profiles` |
| 016 | `engagement_snapshots` |
| 017 | `client_analogue_sets` |
| 018 | `use_case_inventories` |
| 019 | `risk_registers` |
| 020 | `mitigation_selections` (renamed to `risk_registers_solutions` in 037) |
| 021 | `obligations_mappings` (renamed to `obligations` in 038) |
| 022 | `data_sensitivity_matrices` (renamed to `engagements_data_classes` in 039) |
| 023 | `pipeline_specs` |
| 024 | `use_case_verdicts` |
| 025 | `plan_documents` (renamed to `plans` in 040) |
| 026 | `validation_interviews` (renamed to `interview_records` in 041) |
| 027 | `clearance_records` (renamed to `signoffs` in 042) |
| 028 | `audit_trail` |
| 029 | Advisor follow-ups: pin `set_updated_at()` search_path; index `methodology_versions.supersedes` |
| 030-042 | Rename wave A — 13 table renames (see [rename-migration-v06.md](rename-migration-v06.md)) |
| 043 | Rename column `solutions.m_id` → `solutions.s_id` |
| 044 | Rename column `risk_registers_solutions.m_id` → `risk_registers_solutions.s_id` |
| 045 | Rename column `obligations.mapped_m_ids` → `obligations.mapped_s_ids` |
| 046 | Rename FK constraints and indexes for naming consistency |
| 047 | Migrate Solutions ID prefix `M-*` → `S-*`; add `ON UPDATE CASCADE` on the `s_id` FK; rewrite `obligations.mapped_s_ids` and `use_case_templates.typical_mitigations` arrays |
| 048 | Rename remaining legacy index names (pkeys + idx_* on all 13 renamed tables) |
| 049 | Refresh `COMMENT ON TABLE` text for the renamed tables to reflect new names and methodology-prose mapping |

Seed: two rows inserted into `methodology_versions` via `execute_sql`:

- `0.4` released 2026-05-19 — "Architecture A Pattern 1/Pattern 2 split + simplified Gateway + three-vector risk model".
- `0.5-draft` released 2026-05-20 — "Database materialisation; first master-data and dummy-engagement seed". `supersedes = 0.4`.

No further seeding at v0.1; master-data and dummy-engagement seeding is wave 2.
