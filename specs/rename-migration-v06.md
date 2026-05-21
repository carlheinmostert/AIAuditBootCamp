# Data-layer rename migration — v0.5-draft

**Date:** 2026-05-20
**Methodology version:** `0.5-draft` (unchanged — this is a data restructure, not a methodology change)
**Database project:** Supabase `nyetowbhkdchxkpalpmy`
**Migration range:** 030 → 049 (20 migrations)
**Companion documents:** [schema-overview.md](schema-overview.md), [master-data-seed-v05.md](master-data-seed-v05.md), [dummy-engagement-fincore.md](dummy-engagement-fincore.md), [CONTEXT.md](../CONTEXT.md).

---

## 1. Why this migration exists

The methodology has two parallel namespaces:

1. **Methodology prose.** Uses "Canonical Mitigation", "Solutions Inventory", "Analogue Library", "Data Sensitivity Matrix", "Clearance Records" — these are *role* words: what a thing *is doing* in the methodology narrative.
2. **Data layer.** The Supabase schema needed cleaner *noun* names that read well in SQL, ORM bindings, and the Data Navigator: `solutions`, `risk_classes`, `engagements_data_classes`, `signoffs`.

Until v0.5-draft these two namespaces were collapsed — the schema mirrored the prose verbatim. That carried two costs:

- **Verbosity.** `mitigation_selections.m_id → solutions_inventory.m_id` reads worse than `risk_registers_solutions.s_id → solutions.s_id`.
- **Conceptual conflation.** A "Solution" is the *thing*; "Mitigation" is the *role* the Solution plays when applied to a Risk. Treating them as one name made it hard to talk about Solutions that serve non-Mitigation purposes (the same Solution can underpin a Sanctioned use case, satisfy a regulatory obligation, etc.).

Carl chose the **soft update** posture: rename the data layer, keep the methodology prose unchanged. The word "Mitigation" lives on as the role a Solution plays; the data noun is `solutions`/`S-`.

---

## 2. Scope of changes

### 2.1 Table renames (13)

| Old name | → | New name | Rationale |
|---|---|---|---|
| `analogue_library` | → | `risk_classes` | Library is a master-data shape, not a concept; the rows *are* the risk classes |
| `solutions_inventory` | → | `solutions` | The collection noun is the catalogue itself |
| `regulations_library` | → | `regulations` | Same reasoning as risk_classes |
| `vocabulary_library` | → | `vocabulary_patterns` | The rows are patterns; library is housekeeping |
| `in_scope_tools_catalogue` | → | `tools` | The methodology decides what is in/out of scope per engagement; the catalogue is just the universe of tools |
| `data_classes_library` | → | `data_classes` | Same |
| `mitigation_maturity_levels` | → | `solution_maturity_levels` | Maturity attaches to the Solution noun, not the Mitigation role |
| `mitigation_selections` | → | `risk_registers_solutions` | Standard PostgreSQL many-to-many naming: `<parent_a>_<parent_b>` |
| `obligations_mappings` | → | `obligations` | The rows *are* obligations; the mapping is what each row carries |
| `data_sensitivity_matrices` | → | `engagements_data_classes` | The matrix is a junction between engagements and data_classes |
| `plan_documents` | → | `plans` | The rows are Plans; "document" is a rendering attribute |
| `validation_interviews` | → | `interview_records` | The rows are records of an interview, not the interview itself |
| `clearance_records` | → | `signoffs` | A signoff is the canonical noun; clearance is the aggregate state achieved when all signoffs are present |

### 2.2 Column renames (3)

| Table | Old column | → | New column |
|---|---|---|---|
| `solutions` (was `solutions_inventory`) | `m_id` (PK) | → | `s_id` |
| `risk_registers_solutions` (was `mitigation_selections`) | `m_id` (FK) | → | `s_id` |
| `obligations` (was `obligations_mappings`) | `mapped_m_ids` (text[]) | → | `mapped_s_ids` |

### 2.3 Columns DELIBERATELY NOT renamed

These columns carry the **role** name, not the entity name — they describe what the values do (act as Mitigations), not what they are:

- `solutions.risks_mitigated` (text[]) — array of AL-IDs the solution can mitigate
- `use_case_templates.typical_mitigations` (text[]) — array of S-IDs typical for the template

The methodology prose treats "Mitigation" as a verb-flavoured noun: *the role of being applied to a Risk*. Keeping these column names preserves that distinction.

### 2.4 ID prefix migration

Solutions IDs migrated `M-*` → `S-*` across:

- `solutions.s_id` (PK, 13 rows)
- `risk_registers_solutions.s_id` (FK, 23 rows; cascaded automatically once `ON UPDATE CASCADE` was added)
- `obligations.mapped_s_ids` (text[] in 5 rows — rewritten via unnest+aggregate to preserve element order)
- `use_case_templates.typical_mitigations` (text[] in 10 rows — same transformation)

The `AL-*` prefix on Risk Classes is **unchanged** — Carl's instruction. "Analogue" is the methodology-canonical term for the framing concept; the table noun changes but the ID prefix stays.

---

## 3. Migration numbers

| # | Name | Purpose |
|---|---|---|
| 030 | `rename_analogue_library_to_risk_classes` | Table rename |
| 031 | `rename_solutions_inventory_to_solutions` | Table rename |
| 032 | `rename_regulations_library_to_regulations` | Table rename |
| 033 | `rename_vocabulary_library_to_vocabulary_patterns` | Table rename |
| 034 | `rename_in_scope_tools_catalogue_to_tools` | Table rename |
| 035 | `rename_data_classes_library_to_data_classes` | Table rename |
| 036 | `rename_mitigation_maturity_levels_to_solution_maturity_levels` | Table rename |
| 037 | `rename_mitigation_selections_to_risk_registers_solutions` | Table rename |
| 038 | `rename_obligations_mappings_to_obligations` | Table rename |
| 039 | `rename_data_sensitivity_matrices_to_engagements_data_classes` | Table rename |
| 040 | `rename_plan_documents_to_plans` | Table rename |
| 041 | `rename_validation_interviews_to_interview_records` | Table rename |
| 042 | `rename_clearance_records_to_signoffs` | Table rename |
| 043 | `rename_solutions_m_id_to_s_id` | Column rename |
| 044 | `rename_risk_registers_solutions_m_id_to_s_id` | Column rename |
| 045 | `rename_obligations_mapped_m_ids_to_mapped_s_ids` | Column rename |
| 046 | `rename_fk_constraints_and_indexes` | Cosmetic: align constraint and index names with new table names |
| 047 | `migrate_m_to_s_id_prefix` | Drop FK → UPDATE solutions PK → UPDATE child FK → rebuild FK with `ON UPDATE CASCADE` → rewrite text[] arrays |
| 048 | `rename_remaining_legacy_indexes` | Rename all remaining pkey + idx_* indexes on the 13 renamed tables (caught in post-verification sweep) |
| 049 | `update_table_comments_for_renames` | Refresh `COMMENT ON TABLE` text on all 14 renamed/touched tables; comments now reference the new names and explicitly cross-link the methodology-prose role names |

PostgreSQL carries FK constraints across `ALTER TABLE ... RENAME TO` automatically (constraints reference table OID, not name). The 13 table renames therefore did not require constraint surgery — only migration 046 renamed the constraint *labels* for cosmetic consistency.

The ID prefix migration (047) was the only step that required FK surgery: the original FK on `risk_registers_solutions.s_id → solutions.s_id` had no `ON UPDATE` clause (default `NO ACTION`), so dropping → updating → rebuilding with `ON UPDATE CASCADE` was the safest approach.

---

## 4. Verification

Post-migration counts (verified via `execute_sql`):

```
solutions WHERE s_id LIKE 'S-%' : 13   ✓
solutions WHERE s_id LIKE 'M-%' : 0    ✓
risk_registers_solutions        : 23   ✓
risk_registers_solutions M-%    : 0    ✓
obligations rows with M-* refs  : 0    ✓
use_case_templates rows M-* refs: 0    ✓
```

All 13 expected new table names exist; all 13 old names are absent from `pg_tables`. The Data Navigator picker dropdown lists the new names; opening `risk_classes` returns 8 rows; opening `solutions` returns 13 rows with `s_id` like `S-ANON-PROXY-PILOT`.

`get_advisors` (security + performance) returns the same baseline findings as before this migration — no new issues introduced. The 27 ERROR-level `rls_disabled_in_public` findings remain (carried over from initial materialisation; RLS deferred per `schema-overview.md §7.1`). Performance shows the expected `unused_index` INFO entries on freshly-renamed indexes — these will age out as the new index names are exercised.

---

## 5. What was NOT updated and why

Methodology prose can keep "Canonical Mitigation" as the term for "a Solution in its Mitigation role." Only the data noun and IDs change. The following files therefore retain their original wording (with the EXCEPTION that any literal SQL examples or table-name code blocks inside them were updated where they would otherwise read as broken):

- **`CONTEXT.md`** — Glossary entries for "Canonical Mitigation", "Solutions Inventory", "Analogue Library", "Mitigation Maturity", "Data Sensitivity Matrix", "Clearance Records" remain the methodology-canonical role names.
- **`specs/reference-architecture-a.md`** — Architecture prose uses Capability anchors (G1–G10) and Reference Architecture vocabulary; not data-layer.
- **`specs/capability-catalogue.md`** — Capability and G-reference prose stays. References to specific table or column names that would now be broken were touched only where they appear in literal SQL or schema-quoting blocks.
- **Memory files under `~/.claude/projects/-Users-chm-dev-AIAuditBootCamp/memory/`** — Historical project memory; not load-bearing for current operations.
- **`docs/checkpoints/`** and **`docs/handoffs/`** — Historical session records, intentionally frozen.

The principle: **methodology prose can keep using "Mitigation", "Solutions Inventory", "Analogue Library" as the names of the roles or concepts.** Only the database nouns and identifier prefixes have moved.

---

## 6. Files updated (technical docs)

The following files were updated to reflect the rename:

- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/specs/schema-overview.md` — v0.2: comprehensive rewrite of all affected table sections + migration inventory extended through 047.
- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/specs/master-data-seed-v05.md` — Table references updated; example row IDs migrated to `S-*`; rename-note prelude added.
- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/specs/dummy-engagement-fincore.md` — Engagement-layer table references updated; FincoreCapital `M-*` walkthrough migrated to `S-*`; rename-note prelude added.
- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/methodology-portal/assets/scripts.js` — Schema descriptor (TABLE_SCHEMAS), ALL_TABLES list, default entry table, FK references, and reverse-relationship strings all updated to new names.
- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/methodology-portal/index.html` — Mermaid Context Diagram, Mermaid ER block, Status table rows, Schema landscape lists, and `window.ENTITY_DESCRIPTIONS` keys+cross-references all updated.
- `/Users/chm/dev/AIAuditBootCamp/.claude/worktrees/hardcore-matsumoto-d97348/specs/rename-migration-v06.md` — this document.

---

## 7. Carl review notes

1. **Methodology-version bump?** This change was applied at `methodology_version = 0.5-draft` unchanged. If the intent is to mark the data-layer restructure as a methodology milestone, the next version bump (0.5 → 0.6) is the natural moment. Today, no per-row versioning changed.
2. **Constraint cosmetics.** Migration 046 renamed all FK constraints and indexes to align with the new table/column names. This is purely cosmetic and could be deferred if it ever becomes a hassle.
3. **The `S-22-THIRD-PARTY-REVIEW` row** keeps its anomalous numeric infix (`22`) — that was inherited from the original master-data seed and not touched here. Worth deciding whether the prefix-numbering convention should be regularised in a future master-data refresh.
4. **No methodology terminology was changed.** Carl's "soft update" choice means the spec corpus (CONTEXT.md, reference-architecture-a.md, capability-catalogue.md) continues to use "Canonical Mitigation", "Solutions Inventory", etc. as role/concept names. If Carl later wants the methodology vocabulary to align with the new data nouns, that is a separate, larger task that touches the deck, the brochure, and every Phase-2 skill prompt.
