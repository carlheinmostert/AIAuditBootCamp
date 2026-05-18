# Resume prompt — for tomorrow's session

Paste the block below as your first message in a fresh session to load full context efficiently.

---

```
Resuming AI Audit Boot Camp methodology work from yesterday's handoff.

Please:

1. Read docs/handoffs/HANDOVER_2026-05-18.md to load session context.
2. Read docs/checkpoints/CHECKPOINT_2026-05-18.md for the full state snapshot.
3. Surface the 6 open reaction items from the handoff so I can answer them.

Then wait for me to either react to those items or redirect to another
thread on the queue.
```

---

## Why this works

The fresh agent will:

- Load the handoff document — gets the orientation, the 6 open items, and references to canonical artefacts.
- Load the checkpoint — gets the full state snapshot, version numbers, what's locked vs. in-flight.
- Auto-load `MEMORY.md` at session start — gets all the project memories and feedback rules from this session.
- Surface the open items numbered — Carl can respond `1 yes, 2 no, ...` directly.

## Alternative one-liners that also work

- `where are we?` — agent will pull the checkpoint and orient.
- `let's continue` — agent should read the handoff first; nudge it if it skips.
- `react to the open items` — agent should surface them immediately.

## If the agent appears lost

Tell it to:

> Read `docs/handoffs/HANDOVER_2026-05-18.md`. That's the canonical orientation for this session.

The handoff document carries enough context that a session that has read it should be productive within five minutes.
