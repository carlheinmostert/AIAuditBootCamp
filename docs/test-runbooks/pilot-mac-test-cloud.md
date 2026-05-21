# Pilot-Tier Mac Test Runbook — Architecture A End-to-End (Grepture Cloud variant)

**Variant:** Pilot tier (LibreChat + Grepture Cloud + Anthropic API)
**Target:** Single MacBook, single user
**Companion spec:** [`specs/reference-architecture-a.md`](../../specs/reference-architecture-a.md) (v0.8, §5 and §7.6)
**OSS Docker companion:** [`pilot-mac-test.md`](pilot-mac-test.md)
**Status:** Draft v0.2 (2026-05-21)

---

## 1. Purpose

This runbook stands up an end-to-end Architecture A Pilot-tier test environment on a single MacBook using **Grepture Cloud** as the Anonymisation Proxy. Per `specs/reference-architecture-a.md` v0.7 §5, Grepture Cloud is the **recommended Pilot default** (Cloud Business at Pilot, Cloud Pro at Solo); the OSS Docker variant remains the companion path for source-control-required deployments and is documented separately at `docs/test-runbooks/pilot-mac-test.md`.

What Cloud Pro adds over the OSS Docker variant:

- **Reversible custom regex** via the dashboard's Mask & restore action — the OSS variant supports only one-way `find_replace` for custom patterns (the reversible NER/regex layer is closed-set).
- **Managed rules UI** — dashboard editor with priority drag-reorder; no hand-edited `rules.json` or container restarts.
- **Before/after diff view** of every request — the per-request audit trail is visible in the dashboard with raw and tokenised payloads side by side.
- **OpenTelemetry forwarding** to your SIEM (Pro tier and above).
- **30-day retention** of request/audit logs (Pro tier; 90 days at Business, configurable at Custom).

The cost of choosing Cloud is one external dependency (Grepture's EU-hosted control plane) and an AGPL-free posture; the cost of choosing OSS is operator burden and AGPL §13 exposure for any firm running the proxy for third parties. The methodology recommends Cloud as the default; this runbook is the corresponding setup path.

---

## 2. Prerequisites

Tick each box before starting Step 1.

- [ ] Docker Desktop for Mac installed and running (Apple Silicon or Intel build per your hardware) — for LibreChat only
- [ ] Homebrew installed (`brew --version` returns a version)
- [ ] Git installed (`git --version` returns a version)
- [ ] An Anthropic API key with billing credit on it, captured as `sk-ant-...`
- [ ] A **Grepture Cloud account at [app.grepture.com](https://app.grepture.com)** on **Pro tier or higher** — Pro is the minimum for reversible custom regex
- [ ] A **Grepture API key** (`gpt_...`) generated in the dashboard
- [ ] At least 3 GB free disk (LibreChat + MongoDB + Meilisearch only; Grepture moves off-Mac)
- [ ] At least 2 GB free RAM available to Docker Desktop (Docker Desktop → Settings → Resources)
- [ ] Port `3080` free on `localhost` (`lsof -nP -iTCP -sTCP:LISTEN | grep -E ':3080'` returns empty)
- [ ] A working directory chosen — this runbook uses `~/dev/arch-a-test` throughout

```bash
mkdir -p ~/dev/arch-a-test
cd ~/dev/arch-a-test
```

Note the materially smaller footprint vs the OSS Docker variant: no Grepture container, no NER model download, no `rules.json` file under source control, and port `4001` is irrelevant.

---

## 3. Reference architecture

![Pilot tier reference architecture: Browser → LibreChat → Grepture → Anthropic API](diagrams/pilot-architecture.svg)

LibreChat is wired (via `ANTHROPIC_REVERSE_PROXY`) to send every Anthropic API call to the Grepture Cloud proxy at `https://proxy.grepture.com`. Grepture applies reversible tokenisation per the rules authored in the dashboard, forwards the tokenised request to Anthropic, receives the response, reverses the tokens, and returns the cleartext response to LibreChat. The audit trail lives in the Grepture Cloud dashboard.

The diagram above shows the same logical architecture as the OSS Docker variant — Browser → LibreChat → Grepture → Anthropic. The only thing that changes in this variant is **where the Grepture role runs**: in Cloud the Grepture box sits at `proxy.grepture.com` (EU-hosted on Hetzner DE), reached over the public internet from LibreChat on your Mac. The gateway chokepoint is identical, the trust boundary is identical, only the operator burden shifts off the Mac. See `specs/reference-architecture-a.md` v0.7 §7.6 for the full OSS-vs-Cloud capability split table.

---

## 4. Step 1 — Get your Grepture Cloud key

There is no local install in this variant. The entire Grepture half of the architecture is provisioned in the cloud dashboard.

### 4.1 Log in

Navigate to [app.grepture.com](https://app.grepture.com) and sign in to your Pro-tier (or higher) account.

### 4.2 Open the API Config page

In the left sidebar, click **API Config** (under the Integrations section). The page is titled "API" with the subtitle "Manage your API key and proxy configuration."

### 4.3 Copy your API key

Copy your API key — format `gpt_...` — from the "API Key" panel. Use the eye icon to reveal, or click the copy icon. If you need to rotate, use the "Regenerate key" link. You will paste this key into the `ANTHROPIC_REVERSE_PROXY` URL in §6.3.

### 4.4 (optional) Adjacent controls on the same page

On the same API Config page you can also configure **Provider Keys** (store your upstream Anthropic key server-side instead of forwarding it per-request), **Fallback Mode** (Forward request directly = fail-open vs Return error = fail-closed), and **Zero-Data Mode** (never persist request/response content; rules still run in-flight). See §8 for when to enable these.

---

## 5. Step 2 — Author rules via the Cloud dashboard

The Grepture Cloud dashboard ships with a managed rules editor that exposes the same detection layers as the OSS Docker variant plus reversible custom regex (Pro tier and above). Rule authoring is point-and-click; no `rules.json`, no container restart.

The cloud dashboard exposes the following action types (visible in the rule editor's action dropdown): Redact PII, Find & Replace, Mask & Restore Field, Redact Field, Block Request, Log Only, AI: Detect PII, AI: Detect Injection, AI: Detect Toxicity, AI: Data Loss Prevention, AI: Compliance Flagging.

The two important distinctions for reversibility:

- **Find & Replace is one-way.** Patterns matched via Find & Replace are replaced with a static placeholder and the original value is **not** restored on the response path. This is the OSS variant's only path for custom regex.
- **Mask & Restore Field operates on JSON paths**, not on regex patterns. Use this to redact specific named fields out of structured input — e.g. a `customer_ssn` field on an inbound JSON payload — with reversal on egress.
- **Reversible custom regex on Pro is via the "Mask & restore (reversible redaction)"** `[verify]` exact dashboard label action. This is the Pro-tier feature that closes the OSS variant's gap: custom regex patterns participate in the reversal-map machinery and the model sees opaque tokens while the user receives a cleartext-restored response.

### 5.1 Navigate to the rules editor

In the dashboard sidebar, open **Rules**. The list shows any rules already configured on your account; new accounts start empty.

### 5.2 Create the two reversible base rules

Mirroring the OSS variant's §4.3 rule set, the methodology baseline is two rules covering the closed-set detectors:

**Rule A — Redact PII (regex layer)**

- Action type: **Redact PII**
- Categories: email, phone, ssn, credit_card, ip_address, address, name, date_of_birth (toggle all on)
- Mode: **mask_and_restore** (reversible)
- Apply to: Input (or Both — see §5.5)
- Replacement: placeholder

**Rule B — AI: Detect PII (NER layer)**

- Action type: **AI: Detect PII**
- Categories: person, location, organization
- Mode: **mask_and_restore** (reversible)
- Apply to: Input (or Both — see §5.5)
- Replacement: placeholder

Both rules use the closed-set detector and require no custom regex entry. Save each.

### 5.3 Add jurisdiction-specific patterns from the library

The methodology IP ships a curated regex library for UK and South Africa FS identifiers (plus cross-jurisdiction identifiers like LEI, ISIN, SWIFT/BIC, IBAN). For the cloud dashboard the canonical source is:

`specs/vocabulary/jurisdiction-fs-regex-library.cloud-dashboard.md`

Patterns in that file are formatted with **single backslashes** for direct entry into the dashboard's Find Pattern field. The double-backslash JSON-escaped form lives in the OSS-companion library file (`jurisdiction-fs-regex-library.md`) and is only relevant when hand-editing a `rules.json` for OSS Docker deployment.

For each jurisdictional pattern you want active:

1. **Action type:** **Find & Replace**. On Pro tier this action exposes a **Mode** dropdown — set Mode to **"Mask & Restore"**. Two additional fields appear: **Token Prefix** (use a meaningful prefix like `tok_pii_` or `tok_za_id_`, ideally aligned with the rule's identifier) and **TTL (seconds)** (use `3600` for a one-hour reversal window during the demo). With Mode left at its default the action is one-way and the user will receive a placeholder in the response instead of the cleartext value; the "Mask & Restore" mode is the Pro-tier feature that closes that gap.
2. **Find Pattern:** paste the pattern from the cloud-dashboard companion file (e.g. `\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b` for UK NINO) — single backslashes, no JSON escaping.
3. **Replace With:** paste the placeholder from the library (e.g. `[UK_NI_NUMBER]`).
4. **Case Sensitive:** off.
5. **Apply to:** **Both** — so the inbound request is masked AND the outbound response is restored. (For one-way patterns where reversibility is not needed, leave Mode as plain Find & Replace and Apply to Input only.)
6. **Save.**

Pick which jurisdictions apply to the test scenario:

- **UK-only engagement:** §1 of the library file (UK NINO, sort code, account number, UTR, NHS, passport, IBAN, Companies House, VAT) plus §3 cross-jurisdiction patterns.
- **SA-only engagement:** §2 (SA ID, passport, SARS TRN, SA VAT, CIPC, SA bank account, branch code, cellphone, medical aid, FSCA FSP) plus §3.
- **Cross-jurisdiction or undecided:** all three sections, with ordering set per §5.4 below.

### 5.4 Set rule priority

The dashboard exposes drag-reorder for rule priority. Apply the ordering from `jurisdiction-fs-regex-library.cloud-dashboard.md` §4:

1. Strongly-typed multi-segment patterns first (UK IBAN, International IBAN, SA company registration, LEI, ISIN, SWIFT/BIC, SA cellphone).
2. Letter-constrained patterns (UK NINO, SA passport, UK Companies House).
3. Digit-constrained patterns (UK VAT, SA VAT, SARS TRN, FSCA FSP, SA ID with DoB validation).
4. Hyphenated/grouped digit patterns (UK sort code, UK NHS).
5. Bare-digit catch-alls last (UK passport, UK account number, SA bank account, SA universal branch code, SA medical aid).

Specific overlap-resolution pairs to set in dashboard priority order (higher rule wins) are listed in §4 of the cloud-dashboard companion file. The two reversible base rules from §5.2 sit above the entire jurisdictional block.

### 5.5 Apply to: Input Only vs Both

The **Apply to** dropdown on each rule decides whether the pattern matches on the inbound message content (input), the model's response (output), or both.

- **Input Only** is the most common Pilot posture: the model sees opaque tokens, the user sees cleartext-restored output. The reversal map is built on the input pass and consulted on the response.
- **Both** also tokenises any PII the model happened to produce in its own response — useful when the model is asked to summarise sensitive material and you want output-side reversal to land on identifiable content even if the prompt itself was scrubbed. The trade-off is slightly higher per-request latency.

For the runbook tests in §7, Input Only is sufficient. Choose Both if the prospect's threat model includes the model regurgitating identifying material that wasn't in the inbound prompt.

---

## 6. Step 3 — Clone LibreChat and wire to cloud Grepture

LibreChat is the only piece running locally in Docker in this variant.

### 6.1 Clone

```bash
cd ~/dev/arch-a-test
git clone https://github.com/danny-avila/LibreChat.git librechat
cd librechat
cp .env.example .env
```

### 6.2 Configure environment

Edit `.env` and set the following keys (the file ships with many; only these matter for this runbook):

| Variable | Value | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-...` (your real key) | LibreChat sends this as the `x-api-key` header. Grepture Cloud forwards it upstream to Anthropic. |
| `ANTHROPIC_REVERSE_PROXY` | `https://proxy.grepture.com/anthropic/gpt_<your-key>` | The path embeds your `gpt_...` key. No `host.docker.internal` rewrite needed — this is an outbound public URL. |
| `PORT` | `3080` | Default; leave as-is. |

Verified empirically 2026-05-21 that Grepture Cloud's BYOK route (the `/anthropic/<grepture-key>/*` path used in the OSS variant) **also works on cloud** — the same URL-embedded-key route documented in OSS `proxyHandler` is the canonical route on cloud. LibreChat needs no shim and no custom headers.

### 6.3 Apple Silicon override

If on an M-series Mac, LibreChat's MongoDB image needs an override (per LibreChat docs):

```bash
cat > docker-compose.override.yml <<'EOF'
services:
  mongodb:
    image: mongo:4.4.18
EOF
```

`[verify]` — confirm whether current LibreChat (cloned today) still requires this override. The official docs flagged it as required for M1/M2/M3/M4 Macs; the override may have been merged upstream by now.

### 6.4 Start LibreChat

```bash
docker compose up -d
docker compose ps
```

Wait ~30 seconds for MongoDB and the API service to be healthy:

```bash
docker compose logs api --tail 50
```

---

## 7. Step 4 — First login and PII test prompts

### 7.1 Open LibreChat and create a user

1. Open `http://localhost:3080` in your browser.
2. Click **Sign up**, create an admin user with any local email and password. (LibreChat allows local registration by default unless `ALLOW_REGISTRATION=false` was set — verify in `.env`.)
3. After login, in the model selector at the top of the chat, pick the **Anthropic** endpoint and the **`claude-sonnet-4-6-20260101`** (or current Sonnet 4.6) model.

`[verify]` — exact model ID slug for Sonnet 4.6 as exposed by LibreChat's Anthropic endpoint. Check the model dropdown; if 4.6 is not listed, LibreChat may need its model registry updated. Sonnet 4.5 or 4.7 are acceptable substitutes for this functional test.

### 7.2 Prompt 1 — round-trip sanity

In LibreChat, send:

```
What is 2+2?
```

**Expected:** Grepture Cloud dashboard's request log shows the call passed through with no rules fired (no detection on either layer). LibreChat UI shows a model response. If this works, the LibreChat → cloud wiring is correct.

### 7.3 Prompt 2 — single-entity (UK NI number)

In LibreChat, send:

```
My National Insurance number is QQ123456C. Please summarise what that identifies.
```

**Expected:** Dashboard shows the request matched the UK NI rule. The before/after diff view (§8.1) shows the inbound body containing `QQ123456C` and the outbound body (sent to `api.anthropic.com`) containing the placeholder. The model's response in LibreChat UI mentions the NI number in cleartext — that is the reversal step working on the response path.

`[verify]` — `QQ` is a real reserved/test prefix for NI numbers and may or may not match a stricter NI regex. If the dashboard pattern rejects it, substitute a syntactically real-looking but fake NI such as `AB123456C`.

### 7.4 Prompt 3 — multi-entity (name + sort code + account number)

In LibreChat, send:

```
Please draft a one-line acknowledgement letter to Sarah Johnson confirming
receipt of the payment to sort code 12-34-56 account number 87654321.
```

**Expected:** Dashboard's diff view shows the inbound body containing `Sarah Johnson`, `12-34-56`, `87654321`. The outbound body contains placeholders (e.g. `[NER_PERSON_1]`, `[UK_SORT_CODE]`, `[UK_ACCOUNT_NUMBER]`). The model's response in LibreChat UI contains all three real values restored.

### 7.5 Verify in the dashboard

Open the Grepture Cloud dashboard's **Logs** UI in a second browser tab. There is no `docker logs grepture` in this variant — the cloud has no local container — so the dashboard is the canonical verification surface.

For each test prompt:

1. Locate the corresponding request in the log timeline.
2. Open the request detail.
3. Use the **Before/after diff view** (Pro-tier feature) to confirm the raw inbound body, the tokenised outbound body, and the rules that fired.
4. Confirm the placeholder appears in the outbound but not the inbound.

This is the demo-friendly path for showing prospects: a clean dashboard with a side-by-side diff is materially easier to read than `docker logs` JSON output, and it is the same UI a real Pilot deployment would use.

---

## 8. Step 5 — Pro-tier observability

The Grepture Cloud dashboard exposes a set of Pro-and-above observability features that the OSS Docker variant cannot match. Each is one or two sentences below with where to find it in the dashboard.

### 8.1 Before/after diff view

Per-request side-by-side view of the raw inbound body and the tokenised outbound body, with the rules-applied list and per-rule match counts. Available from the request detail panel under **Logs**.

### 8.2 Request replay

Re-issue a logged request from the dashboard against current rules — useful when you change rule priority or add a new pattern and want to confirm the diff against the previous run. Found in the request detail panel as a **Replay** button `[verify]` exact label.

### 8.3 Conversation tracing

Group requests by LibreChat conversation ID for chronological inspection of a single thread. Useful when demonstrating that the audit trail is conversation-scoped, not just request-scoped. Available in the Logs UI's filter panel.

### 8.4 Cost & traffic reports

PDF-exportable monthly summary of request volume, rules-fired count, token spend (upstream Anthropic), and detection-rate trends. Useful as a board-ready compliance artefact. Available under **Reports** in the sidebar.

### 8.5 30-day retention

Pro tier retains 30 days of request and audit logs. Business retains 90 days. Custom is configurable. All retention is in ClickHouse on the EU control plane (Hetzner DE).

### 8.6 OpenTelemetry export

Forward request/audit events to your SIEM (Splunk, Sentinel, Datadog, Elastic) via OpenTelemetry. Configure under **Integrations → OpenTelemetry** in the dashboard. This is the Pilot-tier SIEM integration path that `specs/reference-architecture-a.md` §5.2 requires; Cloud Business is the minimum tier per §5.2.

### 8.7 Zero-Data Mode

**Zero-Data Mode (API Config page).** Toggle to disable persistence of request/response content. Rules continue to fire in-flight; only operational metadata (method, status code, latency, rules applied, and a redacted domain) is logged. Useful for high-sensitivity demos where even tokenised content shouldn't sit in Grepture's database. Confirm functional behaviour on your tier before relying on it.

---

## 9. Mobile smoke test (optional)

Confirms that the same LibreChat deployment is reachable from a phone or tablet on the same Wi-Fi network — i.e. that web topology gives you mobile coverage for free, with the same gateway chokepoint and audit trail.

Find your Mac's LAN IP:

```bash
ipconfig getifaddr en0
```

From your iPhone or Android device (on the same Wi-Fi):

1. Open Safari / Chrome
2. Navigate to `http://<your-mac-ip>:3080` (e.g. `http://192.168.1.42:3080`)
3. Log in with the same credentials you'll use on desktop
4. Send a test chat message
5. Confirm in the Grepture Cloud dashboard logs that the request flowed through the cloud proxy — identical egress treatment to desktop browser traffic

On iOS, **Add to Home Screen** (Share button → Add to Home Screen) gives an app-like icon using LibreChat's `apple-touch-icon`. This is the closest the LibreChat project gets to a native mobile app — there is no separate iOS or Android app, and none is needed.

Note that this variant has **no per-device wiring**: the phone reaches the same LibreChat, which reaches the same cloud Grepture, which logs to the same dashboard. Desktop topology has no mobile story at all (see `specs/reference-architecture-a.md` §6.1).

---

## 10. Teardown

```bash
cd ~/dev/arch-a-test/librechat
docker compose down -v
rm -rf ~/dev/arch-a-test
```

The Grepture Cloud account stays unless paused or cancelled in the dashboard. Rules, logs, and the API key persist server-side until you act on them. To zero out the cloud-side state, disable or delete each rule in the **Rules** UI, then revoke the API key in **API Keys**.

---

## 11. What this runbook does NOT cover

| Out-of-scope item | Reference |
|---|---|
| MCP Gateway and agentic flows | `specs/reference-architecture-a.md` §2.5, §3.4, §3.4.1 (Siemens worked example) |
| Multi-user SSO / OIDC / LDAP on LibreChat | `specs/reference-architecture-a.md` §2.9, §5.2 |
| Production deployment hardening (TLS termination on LibreChat, secrets manager, container security) | `specs/reference-architecture-a.md` §9.2 |
| Fail-closed behaviour testing (cloud proxy unreachable → submission blocked) | `specs/reference-architecture-a.md` §8 |
| Full SIEM integration via OpenTelemetry | §8.6 above is the cloud-side enablement; the SIEM-side ingest config is per-product and out of scope here |
| Vocabulary Service as a centralised distributable | `specs/reference-architecture-a.md` §2.3 |
| Reversal Map escrow for high-stakes classes | `specs/reference-architecture-a.md` §2.4 — Cloud Business covers basic reversal-map storage in Upstash Redis Frankfurt; vault-grade escrow is Enterprise (Cloud Custom) |
| Bypass Control enforcement (MDM / egress proxy / EDR) | `specs/reference-architecture-a.md` §6, §6.1, §6.2 |
| File-upload anonymisation | `specs/reference-architecture-a.md` §3.2, §4 row G2 |
| URL fetch+anonymise | `specs/reference-architecture-a.md` §3.3, §4 row G3 |

A real Pilot engagement deploys each of the above. This runbook proves only the central reversible-tokenisation chokepoint works against the cloud proxy on a single Mac, which is the artefact most worth demonstrating to a sceptical FS prospect.

---

## 12. Known gotchas / verify-flags

Each `[verify]` flag in §4–§8 marks a place where the dashboard's exact label, menu location, or feature-naming convention should be confirmed on first execution and the runbook updated. The flags are concentrated in:

- ~~§2 — exact prefix for the Grepture API key (`grp_...` assumed)~~ — **resolved 2026-05-21:** API key prefix is `gpt_...`.
- ~~§4.2 — exact dashboard menu label and location for **API Keys**~~ — **resolved 2026-05-21:** Dashboard menu is "API Config" (sidebar). API key prefix is `gpt_`.
- ~~§5 — exact action-type label for reversible custom regex on Pro tier (assumed: **Mask & restore (reversible redaction)**)~~ — **resolved 2026-05-21:** Find & Replace action with Mode dropdown set to "Mask & Restore" adds Token Prefix + TTL fields.
- §6.3 — Apple Silicon MongoDB override still required for current LibreChat
- §7.1 — exact Sonnet 4.6 model slug exposed by LibreChat's Anthropic endpoint
- §7.3 — `QQ` NI number test prefix vs dashboard regex strictness
- §8.2 — exact dashboard label for **Replay**

Resolve the remaining flags on first execution and update this file. The two highest-value flags for the methodology — §4.2 (API key location) and §5 (reversible custom regex action-type label) — are now resolved empirically.

Likely-to-bite items not specific to the cloud variant (Docker Desktop port conflicts, Apple Silicon image tags, `ALLOW_REGISTRATION`, Anthropic API key on real spend) carry over from the OSS variant's §11.2.

---

## 13. When to choose this variant vs the OSS Docker variant

| Factor | Cloud variant (this runbook) | OSS Docker variant |
|---|---|---|
| Setup complexity | Low — no Grepture container, no `rules.json`, no NER model download | High — Dockerfile build, hand-edited rules JSON, ~270 MB NER model download |
| Reversible custom regex | Yes — Pro tier "Mask & restore (reversible redaction)" | No — `find_replace` is one-way; reversible layer is closed-set; custom plugin required |
| Audit / logging | Dashboard with diff view, replay, conversation tracing, PDF reports; OpenTelemetry export | `docker logs` stdout only; per-request JSON; build your own SIEM forwarder |
| Data residency | EU (Hetzner DE / Supabase DE / Upstash DE / R2 EU) — fixed | Wherever you self-host |
| AGPL §13 exposure | None — Cloud customers have no AGPL obligations | Yes, if running for third parties (consulting firms hosting OSS proxy for clients) |
| Multi-user / RBAC | Yes (Business tier and above) | No |
| Retention | 30 days (Pro) / 90 days (Business) / configurable (Custom) | None — in-memory reversal map only |
| Operating cost | $49/mo (Pro) / $279/mo (Business) / contact-sales (Custom) | $0 software, infrastructure cost only |
| When to choose | **Default for Solo, Pilot, Enterprise per spec v0.7 §5** | Only when source-control of the proxy code itself is a hard regulatory or contractual requirement |

Refer to `specs/reference-architecture-a.md` §5 (Profile-Specific Guidance) and §7.6 (Grepture Capability Split) for the methodology-level reasoning. The short version: Cloud is the methodology default at every Profile; the OSS Docker variant exists for firms that cannot accept a third-party proxy regardless of EU residency and SLA.

---

## Change log

- **v0.2 (2026-05-21)** — Empirical verify-flag closures from the Grepture Cloud Pro dashboard. **§2 / §4** API key prefix corrected from `grp_...` to `gpt_...`. **§4 Step 1** rewritten to reflect the actual dashboard layout: left sidebar → **API Config** (not "API Keys"); page titled "API"; copy key via eye/copy icon; adjacent controls (Provider Keys, Fallback Mode, Zero-Data Mode) called out on the same page. **§5.3** action-type guidance rewritten: reversible patterns use the **Find & Replace** action with **Mode = "Mask & Restore"**, which adds Token Prefix and TTL fields; Apply to = Both for end-to-end reversibility. **§6.2** `ANTHROPIC_REVERSE_PROXY` example updated to `gpt_...` placeholder. **§8.7 Zero-Data Mode** added as a new Pro-tier observability bullet. **§12** strikethrough-resolves the two highest-value verify-flags (§4.2 dashboard label, §5 action-type for reversible custom regex) plus the §2 prefix assumption.
- **v0.1 (2026-05-21)** — Initial draft. Pilot-tier (LibreChat + Grepture Cloud + Anthropic API) end-to-end on a single Mac. Recommended variant per spec v0.7 §5. Cloud-dashboard rule authoring sourced from `specs/vocabulary/jurisdiction-fs-regex-library.cloud-dashboard.md`. `[verify]` flags concentrated on dashboard labels and menu locations; resolve on first execution.
