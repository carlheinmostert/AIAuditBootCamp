# Session handover — 2026-05-21 (Portal + Database stream)

Fresh session picking this up should be productive within ~5 minutes of reading this doc plus the linked checkpoint.

## What this session was about

Materialised the AI Audit Boot Camp methodology in Supabase + built a comprehensive methodology portal with a Data Navigator that lets Carl click through the full schema with live data. Plus a coordinated rename migration enforcing a single naming convention across all 27 tables.

Major focus: **building tools for navigating + iterating on the methodology**, not advancing the methodology content itself.

## Canonical references (read these, not this doc)

| Need | Path |
|---|---|
| Today's portal + database state snapshot | `docs/checkpoints/CHECKPOINT_2026-05-21-portal-and-database.md` |
| Parallel session's checkpoint (Grepture-cloud, Vocabulary, Pilot demonstrator) | `docs/checkpoints/CHECKPOINT_2026-05-21.md` (on `main`, NOT in this branch) |
| Full 27-table schema reference | `specs/schema-overview.md` (v0.2) |
| Master-data seed (Tier 1 + 2) | `specs/master-data-seed-v05.md` |
| Dummy engagement (FincoreCapital LLP) walkthrough | `specs/dummy-engagement-fincore.md` |
| Rename migration record | `specs/rename-migration-v06.md` |
| Portal architecture + how to run | `methodology-portal/README.md` |
| Supabase project | `nyetowbhkdchxkpalpmy` (UK / `eu-central-1`) — anon key inline in portal `scripts.js` (read-only) |

## How to start the portal

```bash
cd methodology-portal && ./serve.sh &
sleep 1 && open -a Safari http://localhost:8000/#datanav
```

Data Navigator default entry is `risk_classes`. Click around — click any `risk_classes` row → Inspector populates with the row's fields + a Relationships panel that lets you traverse to `tangible_analogues` (filtered), back-link to parents, etc.

## What is open right now

| Q-ID | Topic | Status |
|---|---|---|
| Q4 (closed) | Spec rewrite Reference Architecture A → v0.4 | ✓ done in this stream BUT main has moved on to v0.8 |
| Q39–Q44 (closed) | Naming-convention rules + 13 table renames + M→S prefix | ✓ all applied in DB + portal |
| – | `regulations` table seed | open — Carl to provide jurisdictional structure |
| – | Tier-2 draft curation | open — `solutions`, `vocabulary_patterns`, `use_case_templates` rows are `0.5-draft` |
| – | Verdict terminology mismatch | open — DB uses `Sanctioned/Conditional/Prohibited`, prose uses `Cleared/...` |
| – | `signoffs.signed_at` should be nullable | open — 2 of 6 Gate-Keeper signoffs documented elsewhere as workaround |

## The merge state

**This stream is on branch `claude/hardcore-matsumoto-d97348` and pushed to origin. NOT yet merged to main.**

The parallel session has pushed substantial methodology IP work to main:
- Reference Architecture A spec advanced v0.4 → v0.8
- Grepture Cloud vs OSS split (new §7.6)
- Vocabulary IP: jurisdiction FS regex library
- Pilot demonstrator runbooks (Mac, Cloud + OSS variants)
- Methodology portal scaffold (v0.1 — superseded by this stream's comprehensive build)

**Three conflicting files** when merging this branch into main:

1. **`CONTEXT.md`** — combine both (their +50 lines + my +30/-13 refinements)
2. **`specs/reference-architecture-a.md`** — main's v0.8 is way ahead; verify whether my Pattern 1/2 + simplified Gateway + three-vector risk model survive their v0.4→v0.8 work; port forward only what's been lost
3. **`methodology-portal/*`** — take this stream's (comprehensive superset of main's v0.1 scaffold)

Additional non-conflict adds from this stream:
- `specs/schema-overview.md`, `specs/master-data-seed-v05.md`, `specs/dummy-engagement-fincore.md`, `specs/rename-migration-v06.md`
- `specs/diagrams/architecture-a-pattern1.svg`, `architecture-a-pattern2.svg`
- `specs/capability-catalogue.md` (renamed from `content-gateway-specification.md` which `main` may still reference)

## Recommended merge approach

1. `git checkout main && git pull --ff-only`
2. `git checkout -b merge/portal-and-database`
3. `git merge --no-ff claude/hardcore-matsumoto-d97348`
4. Resolve `methodology-portal/*` conflicts → **accept this stream's (it's the comprehensive build)**
5. Resolve `CONTEXT.md` → manual merge (additive — both bodies are net-new term entries; combine)
6. Resolve `specs/reference-architecture-a.md` → main's v0.8 is canonical; review what this stream's v0.4 work added that doesn't exist in v0.8 (Pattern 1/2 names, simplified Gateway language, three-vector risk model section) and port forward into v0.8
7. Commit merge; PR to main; review carefully

A subagent dispatched for this merge can do most of it mechanically — but the v0.4→v0.8 spec reconciliation needs human review.

## How Carl wants to be collaborated with (load early)

Memories live in `~/.claude/projects/-Users-chm-dev-AIAuditBootCamp/memory/`. Index at `MEMORY.md`. Key ones for this session's style:

| Memory | Why it mattered today |
|---|---|
| `feedback_default_to_subagent_dispatch.md` | Used heavily — most waves were subagent runs |
| `feedback_number_items_when_seeking_feedback.md` + `feedback_session_wide_question_ids.md` | Used the Q-ID system extensively |
| `feedback_cross_pattern_propagation.md` | Applied when changes affected both Pattern SVGs / both Frontend descriptions |
| `feedback_always_offer_external_artefact_link.md` | Updated mid-session: use `open -a Safari` not file:// markdown links |
| `project_risk_model_three_vectors.md` | Foundational for the Architecture A v0.4 work this stream did (which may have been superseded by main's v0.8 — verify) |

## Skills the next session is likely to invoke

- `superpowers:using-superpowers` auto-triggers
- `grill-with-docs` if Carl resumes methodology grilling
- Direct file / Bash / Supabase MCP for any data-layer work
- `to-prd` / `to-issues` if Carl wants to break the merge/curation into work units

## Mechanical rules to honour

1. **British English** throughout
2. **Number items when asking for reaction** + use session-wide Q-IDs
3. **Open SVGs/HTML in Safari via `open -a Safari`** (file:// markdown links don't work in Claude Code terminal)
4. **Orthogonal-only routing in diagrams** (no diagonals)
5. **Don't push to GitHub every save** — batch per session, push on "sync"/"checkpoint" cue
6. **Default to subagent dispatch** for >30-line writes / multi-file refactors
7. **Methodology prose keeps "Mitigation" terminology** — only data uses Solution/`S-` (Q44b option 2)

## Suggested opening move

Carl is most likely to start with one of:

- *"Pick up the merge"* → walk through the v0.4 vs v0.8 spec reconciliation methodically; dispatch subagent for the mechanical parts; do the spec port forward by hand
- *"Curate the Tier-2 draft master data"* → review `solutions`, `vocabulary_patterns`, `use_case_templates` rows in the Data Navigator; promote from `0.5-draft` → `0.5` where Carl approves
- *"Populate `regulations`"* → jurisdiction structuring conversation; FCA / SEC / FINMA / SRA / etc.
- *"Where are we?"* → surface the merge state + outstanding ledger above

Default if Carl just says "let's continue":
> *Pull the checkpoint at `docs/checkpoints/CHECKPOINT_2026-05-21-portal-and-database.md`. Note merge state: branch pushed; main has parallel session's v0.8 spec + Vocabulary IP + Pilot runbooks that need merging in carefully. Surface §9 of the checkpoint and ask which thread to pull on.*

## Things this stream did NOT do (deliberately deferred)

- Merging to main (see §9 of checkpoint for plan)
- FSP first engagement (FincoreCapital dummy is the calibration substitute)
- Phase mechanics / engagement shape grilling (was in flight before infrastructure pivot — see Q21 in earlier transcript)
- Pricing model
- Pitch deck assembly
- Industry regulatory base layers
