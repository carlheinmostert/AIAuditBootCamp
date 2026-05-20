# AI Audit Boot Camp — Methodology Portal

A static, single-page visual hub for the AI Audit Boot Camp methodology. Renders the canonical specifications, diagrams, and a live explorer of the methodology database.

## Sections

- **Overview** — methodology version and orientation.
- **Process** — phase-by-phase diagram of the engagement flow.
- **Architecture** — Reference Architecture A specification and SVG diagrams (Pattern 1 + Pattern 2).
- **Capabilities** — the Capability Catalogue (G1–G10 content-control dimension).
- **Data Model** — Mermaid context diagram, schema landscape, ER diagram, and a 27-row status table tracking each Supabase table.
- **Data Navigator** — interactive, hyperlinkable explorer of the live Supabase schema. Forward FK and reverse-relationship traversal between tables; JSONB cells collapse/expand; a minimap shows the canvas at a glance.
- **Glossary & Context** — `CONTEXT.md` rendered inline.
- **Principles** — the three foundational commitments (Independent Advisor Posture · Accountability Preservation · Three-Vector Risk Model).

## How to run

The portal is a static site. The Data Navigator fetches live rows from Supabase, which Safari blocks under a `file://` origin (CORS). So we serve it locally:

```sh
cd methodology-portal
./serve.sh
```

Then open <http://localhost:8000> in Safari (or any browser).

To use a different port:

```sh
PORT=8080 ./serve.sh
```

Stop the server with Ctrl-C.

`serve.sh` uses the bundled `python3 -m http.server` — no install step. The portal has zero build pipeline; everything is plain HTML, CSS, vanilla JS, and two CDN scripts (`marked` and `@supabase/supabase-js`).

## How Supabase data flows

- The portal embeds the **anon (publishable) key** for project `nyetowbhkdchxkpalpmy` directly in `assets/scripts.js`. This is the standard read-only browser key — no secret material involved.
- On Data Navigator tab activation the JS opens an initial card for the entry table (`analogue_library` by default) and fires `supabase.from(<table>).select('*').order(...).limit(50)`.
- Every fetch result is cached in-memory by `<entity>|<filter>` key, so reopening a card never re-fetches.
- Clicking a foreign-key cell either flashes the matching row in an already-open parent card, or opens that parent filtered to the linked row.
- Clicking a reverse-relationship cell (`open →`) opens the child table to the right filtered to that parent's children, and draws a curved dashed line from source cell to target rows.
- JSONB cells render a compact summary plus a `[▼]` toggle that expands the full key-value structure inline.

If a fetch fails, the card body renders the Supabase error message inline rather than silently failing.

## How to add a new table

The Data Navigator is descriptor-driven. To make a new table navigable:

1. Open `assets/scripts.js` and find the `schema = { ... }` block.
2. Add an entry keyed by table name with:
   - `pk` — the primary-key column,
   - `columns` — ordered list of columns to render,
   - `foreignKeys` — `[{ column, references: 'parent_table.parent_column' }, ...]`,
   - `reverseRelationships` — `[{ name: '<child_table>', via: '<child_table>.<fk_column>' }, ...]`,
   - `jsonbColumns` — list of JSONB columns to render with the collapsible widget,
   - `orderBy` — column for the initial ORDER BY (usually the PK or a timestamp),
   - `defaultLimit` — initial row cap (default 50).
3. Add the table name to `ALL_TABLES` so it appears in the entry-table picker.
4. Update the Data Model status table in `index.html` if its status has changed.

No build step. Reload the browser and the new table is reachable both via the entry picker and via any FK/reverse-relationship link pointing at it.

## Known limitations (v0.1)

- **Read-only.** No writes from the portal — there is no UI for inserting, updating, or deleting rows. All mutations happen via the Supabase MCP tooling or migrations.
- **No auth.** The portal uses the anon key. Once RLS is enabled on the database (see `specs/schema-overview.md` §7.1), the portal will need an auth flow to keep reading engagement-layer tables.
- **No cross-row analytics.** The Data Navigator is a row-level explorer, not an aggregation tool.
- **Hard 50-row cap.** Each card fetches at most 50 rows. There's no pagination yet — fine for v0.1 when tables hold tens of rows, will need revisiting once seeded engagement data accumulates.
- **Schema descriptor is hand-maintained.** Tables added via migration without a matching descriptor entry will appear in the picker only after the descriptor is updated.

## File layout

```
methodology-portal/
├── README.md                    (this file)
├── serve.sh                     local dev server (python3 http.server)
├── index.html                   single-page portal — all panes + inlined markdown sources
├── process-diagram.svg          process-pane SVG
└── assets/
    ├── scripts.js               pane switching + Data Navigator (vanilla JS + Supabase JS client)
    └── styles.css               all styles
```
