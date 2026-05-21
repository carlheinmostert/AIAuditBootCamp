# Checkpoint — 2026-05-21 (Portal + Database stream)

This checkpoint covers the **portal + database infrastructure** session run in the `claude/hardcore-matsumoto-d97348` worktree, parallel to the Grepture-cloud / Vocabulary-IP / Pilot-demonstrator work that landed on `main` from the `claude/frosty-keller-4bc1e2` worktree.

The two streams are largely independent but **touch some shared files**. See §9 for merge notes.

---

## 1. What this stream did (2026-05-19 → 2026-05-21)

| Wave | Deliverable | Status |
|---|---|---|
| 1 | Supabase schema — 27 tables across master / engagement / audit layers (migrations 001–029) | ✓ applied |
| 2a | Master-data seed — 77 rows across 8 tables stamped `methodology_version = '0.5-draft'` | ✓ applied |
| 2b | Methodology portal wired to live Supabase JS client + local server (`serve.sh`) | ✓ shipped |
| 3 | Dummy engagement — FincoreCapital LLP, 84 rows across 14 engagement tables; end-to-end Phase 1–3 walkthrough | ✓ applied |
| 4 | Data Navigator UX iteration — minimal-column grid, right-docked Object Inspector, FK back-link, reverse-rel counts, JSONB tree, session column add/remove, auto-fit columns, hover-tooltip with entity descriptions | ✓ shipped (v0.3) |
| 5 | Rename migration — 13 tables renamed per new naming convention; M-* → S-* prefix migration on solutions; 3 column renames (migrations 030–049) | ✓ applied |

## 2. Naming convention locked

Single rule, applied to all 27 entities:

> **A table is named for the noun-class of rows it contains, expressed in the methodology's canonical vocabulary, pluralised, and free of use-case verbs or workflow stage names.**

Locked exceptions:
- `audit_trail` retained (industry-standard compound, dual-purpose)
- Methodology prose can keep "Canonical Mitigation" terminology — the word "mitigation" describes the role a Solution plays; only the data layer uses Solution / `S-`

See `specs/rename-migration-v06.md` for full table.

## 3. Database state (live in Supabase project `nyetowbhkdchxkpalpmy`)

**184 rows across 25 tables.** `regulations` and `master_data_versions` intentionally empty.

| Layer | Tables (renamed) | Rows |
|---|---|---|
| Methodology versions | methodology_versions | 2 (0.4 + 0.5-draft) |
| Master — seeded | solution_maturity_levels · data_classes · tools · risk_classes · tangible_analogues | 4·5·10·8·17 |
| Master — draft (0.5-draft) | solutions · vocabulary_patterns · use_case_templates | 13·10·10 |
| Master — empty (pending) | regulations | 0 |
| Engagement (FincoreCapital LLP) | engagements · client_profiles · engagement_snapshots · client_analogue_sets · use_case_inventories · risk_registers · risk_registers_solutions · obligations · engagements_data_classes · pipeline_specs · use_case_verdicts · plans · interview_records · signoffs | 1·1·1·6·6·10·23·5·7·1·6·1·1·4 |
| Audit | skill_versions · audit_trail · master_data_versions | 7·12·0 |

The cohesion trace verifiable in the Data Navigator:

`AL-MNPI-IN-DRAFTS` → `R-003` Risk → 4 Solution selections (Detection + L4 review + Reversal-map escrow + Vocab extension) → `DS-04` Data Class → `UC-003` Use Case → **Conditional** verdict → Plan §5 → Validation feedback FB-001 → Compliance clearance condition

## 4. Methodology portal — what's in it

`methodology-portal/` (run via `./serve.sh` → http://localhost:8000) covers:

| Section | Content |
|---|---|
| Overview | Portal landing |
| Process | The Process diagram (5 swim lanes × 6 phases SVG) |
| Architecture | Pattern 1 SVG + Pattern 2 SVG + full Reference Architecture A spec |
| Capabilities | Capability Catalogue |
| Data Model | (1) Context Diagram (Mermaid ER, zoomable, hover for entity detail), (2) Schema landscape, (3) ER diagram, (4) Status table |
| Data Navigator | Live Supabase-fetched table cards, minimal columns + right-docked Inspector with Relationships section, session column add/remove, auto-fit column on double-click |
| Glossary | CONTEXT.md rendered |
| Principles | Three foundational principle memories rendered |

Architecture decisions: live Supabase JS client (anon key inline, read-only), file-system local server (Python `http.server`), Mermaid + svg-pan-zoom from CDN, vanilla HTML/CSS/JS.

## 5. New project memories (this stream)

None of substance — the naming convention is captured in `specs/rename-migration-v06.md` and `specs/schema-overview.md` rather than as a separate memory. Operating-model + cross-pattern + numbering memories from earlier sessions still apply.

## 6. Outstanding from this stream

| | Item | Notes |
|---|---|---|
| 1 | `regulations` table empty | Awaits Carl's jurisdictional structuring (Tier 3) |
| 2 | `master_data_versions` table empty | No snapshot taken yet; populate when first `methodology_version` bump after seeding |
| 3 | Tier-2 master data draft content | `solutions`, `vocabulary_patterns`, `use_case_templates` rows stamped `0.5-draft`. Need Carl's curation before promoting to `0.5` |
| 4 | RLS-disabled advisor warnings (27) | Documented in `specs/schema-overview.md §7.1`; deferred until multi-tenant |
| 5 | `clearance_records.signed_at` is NOT NULL | Should be NULLABLE to model in-flight clearances (2 Gate-Keepers — Legal + Internal Audit — couldn't be inserted; documented in `engagements.notes` instead). Quick ALTER. |
| 6 | Verdict-terminology mismatch — DB enum is `Sanctioned/Conditional/Prohibited`, methodology prose uses `Cleared/Cleared-with-controls/Blocked` | Lock canonical vocab |
| 7 | `obligations.action` enum lacks `Author` | Used `Amend` and `Renegotiate` instead. Maybe extend |
| 8 | `risk_registers.likelihood/impact` enforces single letters `H/M/L`; long-form in `raw_risk_score` | Consider unifying |
| 9 | Solutions all default to **M1 Draft** maturity | Several (e.g., `S-AUP-AMEND`, `S-VOCAB-CLIENT-EXTENSION`) plausibly M2. Curation pass needed |

## 7. New documents in this stream (not yet on main)

- `specs/schema-overview.md` (v0.2 — full 27-table reference)
- `specs/master-data-seed-v05.md`
- `specs/dummy-engagement-fincore.md`
- `specs/rename-migration-v06.md`
- `methodology-portal/` directory — index.html, assets/, serve.sh, README.md, process-diagram.svg
- `specs/diagrams/architecture-a-pattern1.svg` and `architecture-a-pattern2.svg` (replaces the deleted `architecture-a.svg`)
- `specs/capability-catalogue.md` (renamed from `content-gateway-specification.md`)

## 8. New documents on main (this stream did NOT touch)

The parallel session landed these — they're not in this worktree but are on `origin/main`:

- `docs/checkpoints/CHECKPOINT_2026-05-21.md` (parallel session's checkpoint)
- `docs/handoffs/HANDOVER_2026-05-21.md` (parallel session's handover)
- `docs/test-runbooks/pilot-mac-test.md` + `pilot-mac-test-cloud.md`
- `docs/test-runbooks/diagrams/pilot-architecture.svg`
- `specs/vocabulary/jurisdiction-fs-regex-library.md` + `.cloud-dashboard.md` + `.rules.json`
- A `methodology-portal/` v0.1 scaffold (basic — superseded by this stream's comprehensive build)

The parallel session advanced `specs/reference-architecture-a.md` v0.2 → **v0.8**, with substantial new sections on endpoint topology, composite enforcement, mobile coverage, Echo-back vs Reasoning-about Use Cases, Tokenisation vs Redaction modes, Grepture Cloud vs OSS split, and Zero-Data Mode.

## 9. Merge state — needs careful resolution before main update

Three files conflict between this stream and `main`:

| File | This stream | Main (parallel session) | Resolution |
|---|---|---|---|
| `CONTEXT.md` | +30 / -13 (term refinements) | +50 (new terms: Demonstrator, Echo-back vs Reasoning-about) | **Manual merge — combine both** |
| `specs/reference-architecture-a.md` | +203 / -79 (Pattern 1/2 + simplified Gateway + three-vector risk model — v0.4) | +111 / -12 (advanced v0.4 → v0.8 with Grepture cloud, Use Case taxonomy, Tokenisation modes) | **Main is ahead — most likely take main's v0.8** but verify Pattern 1/2 + simplified Gateway + three-vector model survived; if not, port forward |
| `methodology-portal/*` | Comprehensive build (data layer, Inspector, Context Diagram, ER, all features) | v0.1 scaffold (basic) | **Take this stream's — superset** |

Additional files this stream created that don't exist on main (just need adding):
- `specs/schema-overview.md`, `specs/master-data-seed-v05.md`, `specs/dummy-engagement-fincore.md`, `specs/rename-migration-v06.md`
- `specs/diagrams/architecture-a-pattern1.svg` and `pattern2.svg`
- `specs/capability-catalogue.md` (replacing `content-gateway-specification.md`)
- `methodology-portal/` (comprehensive, replaces main's scaffold)

## 10. Status

- ✓ All work committed to `claude/hardcore-matsumoto-d97348` branch
- ✓ Branch pushed to `origin/claude/hardcore-matsumoto-d97348`
- ✗ **NOT merged to main** — see §9 for merge plan
- ✗ FSP engagement not yet started (dummy FincoreCapital is the calibration substitute)
