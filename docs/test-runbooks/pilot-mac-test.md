# Pilot-Tier Mac Test Runbook — Architecture A End-to-End

**Variant:** Pilot tier (LibreChat + Grepture + Anthropic API)
**Target:** Single MacBook, single user
**Companion spec:** [`specs/reference-architecture-a.md`](../../specs/reference-architecture-a.md)
**Status:** Draft v0.1 (2026-05-20)
**Recommended variant:** This runbook documents the **OSS Docker** path for source-control-required deployments. For the recommended Pilot default (Grepture Cloud Pro/Business), see [pilot-mac-test-cloud.md](pilot-mac-test-cloud.md). Per spec v0.7 §5, Cloud is the methodology default; this OSS variant remains a companion for firms that need source-control of the anonymisation proxy.

---

## 1. Purpose

This runbook stands up an end-to-end Architecture A Pilot-tier test environment on a single MacBook, sufficient to demonstrate the reversible-anonymisation chokepoint to FS prospects. It is a single-user single-Mac variant of what would deploy as a multi-user central web app in a real Pilot engagement. Identity Provider, multi-user SSO, MCP Gateway, and SIEM integration are out of scope here — see §10.

---

## 2. Prerequisites

Tick each box before starting Step 1.

- [ ] Docker Desktop for Mac installed and running (Apple Silicon or Intel build per your hardware)
- [ ] Homebrew installed (`brew --version` returns a version)
- [ ] Git installed (`git --version` returns a version)
- [ ] An Anthropic API key with billing credit on it, captured as `sk-ant-...`
- [ ] At least 5 GB free disk
- [ ] At least 4 GB free RAM available to Docker Desktop (Docker Desktop → Settings → Resources)
- [ ] Ports `3080` and `4001` free on `localhost` (`lsof -nP -iTCP -sTCP:LISTEN | grep -E ':(3080|4001)'` returns empty)
- [ ] A working directory chosen — this runbook uses `~/dev/arch-a-test` throughout

```bash
mkdir -p ~/dev/arch-a-test
cd ~/dev/arch-a-test
```

---

## 3. Reference architecture

![Pilot tier reference architecture: Browser → LibreChat → Grepture → Anthropic API](diagrams/pilot-architecture.svg)

LibreChat is wired (via `ANTHROPIC_REVERSE_PROXY`) to send every Anthropic API call to the Grepture proxy on `localhost:4001`. Grepture applies reversible tokenisation, forwards the tokenised request to Anthropic, receives the response, reverses the tokens, and returns the cleartext response to LibreChat. The audit trail lives in Grepture's logs.

---

## 4. Step 1 — Clone Grepture and start the gateway

### 4.1 Clone

```bash
cd ~/dev/arch-a-test
git clone https://github.com/grepture/proxy.git grepture
cd grepture
```

### 4.2 Configure environment

Grepture's documented + source-confirmed env vars (verified against `github.com/grepture/proxy` README and `src/config.ts`, 2026-05-20):

| Variable | Purpose | This-runbook value |
|---|---|---|
| `PORT` | Listen port | `4001` |
| `GREPTURE_API_KEY` | Optional Bearer token clients must present | `local-pilot-test` |
| `GREPTURE_RULES_FILE` | Path to detection/redaction rules JSON | `/app/rules.json` |
| `GREPTURE_PLUGINS` | Comma-separated plugin module paths | leave blank |
| `AI_ENABLED` | Enable AI-based detection (NER for person names, prompt-injection detection, toxicity) | `true` |
| `GREPTURE_ANTHROPIC_TARGET` | Upstream Anthropic API base URL (undocumented; defaults to `https://api.anthropic.com`) | leave default |

Create `.env` in the `grepture/` directory:

```bash
cat > .env <<'EOF'
PORT=4001
GREPTURE_API_KEY=local-pilot-test
GREPTURE_RULES_FILE=/app/rules.json
AI_ENABLED=true
EOF
```

**Important — first-startup time.** With `AI_ENABLED=true`, Grepture downloads the NER model (`Xenova/distilbert-base-multilingual-cased-ner-hrl`, ~270 MB) on first container start. Expect 30–60 seconds before the proxy is ready to serve requests. Watch progress via `docker logs -f grepture`.

**Upstream key handling (resolved 2026-05-20).** Grepture does **not** store the upstream Anthropic key in any env var — the client (LibreChat in this runbook) sends it per-request via the standard `x-api-key` header, which Grepture forwards to `api.anthropic.com`. See §5.2 for the LibreChat-side config. The tokenisation salt is configured inside `rules.json` per rule (`token_prefix`), not via env.

### 4.3 Author a `rules.json`

Grepture loads its detection and reversible-tokenisation rules from a JSON file mounted at `GREPTURE_RULES_FILE`. Schema confirmed against `grepture/src/types.ts` and `grepture/rules.example.json` (2026-05-20): a **bare JSON array** of rule objects (not wrapped in `{ "rules": [...] }`).

**Two detection layers are available:**

| Action `type` | Detector | Categories (closed set) | Requires `AI_ENABLED=true` |
|---|---|---|---|
| `redact_pii` | Built-in regex | `email`, `phone`, `ssn`, `credit_card`, `ip_address`, `address`, `name`, `date_of_birth` | No |
| `ai_detect_pii` | NER model | `person`, `location`, `organization` | Yes |
| `ai_detect_injection` | Prompt-injection classifier | (single threshold-based detector) | Yes |
| `ai_detect_toxicity` | Toxic-content classifier | `toxic`, `severe_toxic`, `obscene`, `threat`, `insult`, `identity_hate` | Yes |
| `ai_detect_dlp` | Code/secret detector | `source_code`, `credentials`, `internal_document`, `financial_data` | Yes |
| `ai_detect_compliance` | Compliance-domain classifier | `healthcare`, `financial`, `legal`, `insurance` | Yes |

**Important constraint.** The categories are a closed set defined in Grepture's source — you cannot supply custom regex patterns to the `redact_pii` action. UK-specific identifiers (NI number, sort code, UK-format account number) are **not** built-in. For UK FS coverage you must use either (a) a `find_replace` action with a custom regex per identifier, or (b) a custom plugin via `GREPTURE_PLUGINS`. The runbook covers (a) below.

**Reversible tokenisation** requires `mode: "mask_and_restore"` (not `"redact"`) so Grepture stores a reversal map and restores the original entities in the response on the way back to LibreChat.

Minimal Pilot-test rule set using both detection layers:

```bash
cat > rules.json <<'EOF'
[
  {
    "id": "tokenize-regex-pii-input",
    "user_id": "local",
    "team_id": "local",
    "name": "Tokenize regex-detected PII on input (reversible)",
    "description": "Built-in regex PII across email, phone, SSN, credit card, IP, address, name, DOB. Reversible.",
    "enabled": true,
    "apply_to": "input",
    "sampling_rate": 100,
    "timeout_seconds": 60,
    "match_all": true,
    "conditions": [],
    "actions": [
      {
        "id": "1",
        "type": "redact_pii",
        "enabled": true,
        "categories": ["email", "phone", "ssn", "credit_card", "ip_address", "address", "name", "date_of_birth"],
        "replacement": "placeholder",
        "mode": "mask_and_restore",
        "token_prefix": "pii_",
        "ttl_seconds": 3600
      }
    ],
    "created_at": "2026-05-20T00:00:00Z",
    "updated_at": "2026-05-20T00:00:00Z"
  },
  {
    "id": "tokenize-ai-pii-input",
    "user_id": "local",
    "team_id": "local",
    "name": "Tokenize NER-detected PII on input (reversible)",
    "description": "AI/NER PII across person, location, organization. Requires AI_ENABLED=true.",
    "enabled": true,
    "apply_to": "input",
    "sampling_rate": 100,
    "timeout_seconds": 60,
    "match_all": true,
    "conditions": [],
    "actions": [
      {
        "id": "1",
        "type": "ai_detect_pii",
        "enabled": true,
        "categories": ["person", "location", "organization"],
        "replacement": "placeholder",
        "mode": "mask_and_restore",
        "token_prefix": "ner_",
        "ttl_seconds": 3600
      }
    ],
    "created_at": "2026-05-20T00:00:00Z",
    "updated_at": "2026-05-20T00:00:00Z"
  }
]
EOF
```

**Jurisdiction-specific extension (UK + ZA).** A Vocabulary Service contribution covering UK and South Africa FS identifiers (NI number, sort code, SA ID, SA tax number, etc.) is documented at `specs/vocabulary/jurisdiction-fs-regex-library.md` with a drop-in rules JSON at `specs/vocabulary/jurisdiction-fs-regex-library.rules.json`. These use `find_replace` and are one-way (see §4.6). Append the library's rules to your `rules.json` AFTER the two reversible rules above; restart Grepture to load.

**Mode selection — when to use `mask_and_restore` vs `redact`.** Grepture exposes two transformation modes against detected entities. The runbook's rule set above uses `mask_and_restore` throughout — that is the right default for input PII because it lets the model see opaque tokens while the user still receives a cleartext-restored response.

| Mode | What it does | Reversibility | Use when |
|---|---|---|---|
| `mask_and_restore` (with `replacement: "placeholder"`) | Replaces each occurrence with a unique placeholder (e.g. `pii_5de16c82-...`), stores a reversal map, restores cleartext on egress to the client | Yes — round-trip clean | **Default for input PII.** Model sees opaque token, user receives cleartext-restored response |
| `redact` (with `replacement: "placeholder"`) | Replaces with a static string (e.g. `[REDACTED]`). No reversal map. | No | Category is *policy-prohibited* from leaving the firm; the reversal map itself would be a sensitive store |
| `redact` (with `replacement: "hash"`) | Deterministic hash of the value (same input → same hash) | No | You want consistency across requests (e.g. detecting duplicates) but never need to recover the value |
| `redact` (with `replacement: "mask"`) | Char-mask like `4111-XXXX-XXXX-1111` | No | Display-side obfuscation; rare for a gateway |

**Decision rule.** Use `mask_and_restore` for input PII by default; use `redact` only for policy-prohibited categories where the reversal map itself would be a compliance liability, or for output-side filtering of categories that shouldn't reach the user even if the model produces them. See `specs/reference-architecture-a.md` §4.6 for the fuller treatment (including the direction × mode table and the methodology binding to the Use Case Inventory's Required Mitigations column).

**Restart Grepture to load the new rules:**

```bash
docker stop grepture && docker rm grepture
docker run -d --name grepture --env-file .env -p 4001:4001 \
  -v "$(pwd)/rules.json:/app/rules.json:ro" grepture-proxy
docker logs -f grepture
```

### 4.4 Start the gateway

Confirmed empirically on 2026-05-20: the repo does **not** ship a default `docker-compose.yml`. Use the Dockerfile build:

```bash
docker build -t grepture-proxy .
docker run -d --name grepture \
  --env-file .env \
  -p 4001:4001 \
  -v "$(pwd)/rules.json:/app/rules.json:ro" \
  grepture-proxy
docker ps --filter name=grepture
```

**Note on `docker-compose.cloud.yml`** — the repo does ship a `docker-compose.cloud.yml` that references a pre-built image at `ghcr.io/grepture/proxy-cloud:latest`. That image is **private** on GitHub Container Registry — pulling it returns `unauthorized` without a GitHub PAT (`read:packages` scope) and a prior `docker login ghcr.io`. For an open-source Pilot test, build from source via the Dockerfile path above; for production or paid-tier use, request access to the cloud image from Grepture.

### 4.5 Smoke test

```bash
curl -sS -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer local-pilot-test" \
  http://localhost:4001/
```

**How to read the response:**

| HTTP code | Meaning | Action |
|---|---|---|
| `200`, `404`, `405` | Container is listening and responding. `404` on `/` is normal when no root endpoint is defined. | Proceed to §5. |
| `401` | Container is up and auth middleware is alive, but your Bearer token doesn't match. **This is also a pass signal** for liveness — only the auth check failed. | Confirm `GREPTURE_API_KEY` in `grepture/.env` matches the token in the curl header (default in this runbook: `local-pilot-test`). |
| Connection refused / timeout | Container is not listening. | Inspect logs: `docker logs grepture --tail 100`. Confirm `docker ps --filter name=grepture` shows the container as `Up`. |

If the gateway is alive but `/` 404s with auth, try known health paths to find the real one:

```bash
for path in /health /healthz /status /v1/health; do
  echo -n "GET $path → "
  curl -sS -o /dev/null -w "%{http_code}\n" \
    -H "Authorization: Bearer local-pilot-test" \
    "http://localhost:4001${path}"
done
```

Confirmed empirically on 2026-05-20: bare `GET /` with the Bearer token returns 401 when auth is enabled — that 401 is the liveness signal here, not a failure.

---

## 5. Step 2 — Clone LibreChat and wire it to Grepture

### 5.1 Clone

```bash
cd ~/dev/arch-a-test
git clone https://github.com/danny-avila/LibreChat.git librechat
cd librechat
cp .env.example .env
```

### 5.2 Configure environment

Edit `.env` and set the following keys (the file ships with many keys; only these matter for this runbook):

| Variable | Value | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | `sk-ant-...` (your real key) | LibreChat sends this as the `x-api-key` header. Grepture forwards it upstream to Anthropic. |
| `ANTHROPIC_REVERSE_PROXY` | `http://host.docker.internal:4001/anthropic/local-pilot-test` | The path embeds the Grepture key. LibreChat in Docker reaches Mac-host services via `host.docker.internal`. |
| `PORT` | `3080` | Default; leave as-is. |

Verified against `docs.librechat.ai/docs/configuration/dotenv` (2026-05-20): `ANTHROPIC_REVERSE_PROXY` is the canonical variable name; `ANTHROPIC_API_KEY` is the canonical key variable; `PORT` defaults to `3080`.

**Resolved 2026-05-20 — no shim needed.** Grepture exposes an undocumented "BYOK" (Bring Your Own Key) route at `/anthropic/<grepture-key>/*` that handles this case natively (source: `grepture/src/proxy/anthropic-byok-middleware.ts`). The route:

1. Reads the Grepture key from the URL path (in this runbook: `local-pilot-test`, matching `GREPTURE_API_KEY` in `grepture/.env`).
2. Reads the upstream Anthropic key from the standard `x-api-key` header (LibreChat sends this automatically when `ANTHROPIC_API_KEY` is set).
3. Internally sets `Authorization: Bearer <grepture-key>` so Grepture's `proxyHandler` auth gate is satisfied.
4. Forwards to `https://api.anthropic.com/v1/messages` (or whatever `GREPTURE_ANTHROPIC_TARGET` resolves to, default upstream) with the original `x-api-key` preserved on the outbound call.

This means LibreChat needs no custom headers and no intermediate shim container — the standard LibreChat-→-Anthropic reverse-proxy mechanism works as-is, with Grepture in the middle doing reversible tokenisation per `rules.json`.

For comparison, the README-documented `/proxy/` route requires `X-Grepture-Target` and `X-Grepture-Auth-Forward` headers per request, which LibreChat cannot inject natively. The BYOK route is the right path for any LibreChat-style reverse-proxy client.

### 5.3 Apple Silicon override

If on an M-series Mac, LibreChat's MongoDB image needs an override (per LibreChat docs):

```bash
cat > docker-compose.override.yml <<'EOF'
services:
  mongodb:
    image: mongo:4.4.18
EOF
```

`[verify]` — confirm whether current LibreChat (cloned today) still requires this override. The official docs flagged it as required for M1/M2/M3/M4 Macs; the override may have been merged upstream by now.

### 5.4 Start LibreChat

```bash
docker compose up -d
docker compose ps
```

Wait ~30 seconds for MongoDB and the API service to be healthy:

```bash
docker compose logs api --tail 50
```

### 5.5 Mobile smoke test (optional)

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
5. Confirm in Grepture's logs (`docker logs grepture --tail 50`) that the request flowed through the gateway — identical egress treatment to desktop browser traffic

On iOS, **Add to Home Screen** (Share button → Add to Home Screen) gives an app-like icon using LibreChat's `apple-touch-icon`. This is the closest the LibreChat project gets to a native mobile app — there is no separate iOS or Android app, and none is needed.

**Methodology note.** This is the §6.1 mobile-coverage claim in `specs/reference-architecture-a.md` made tangible. Desktop-topology UIs (Cherry Studio, Jan) have no mobile equivalent at all — if a Client's operators do any meaningful work on phones, web topology is the only honest choice regardless of the desktop composite-enforcement story.

---

## 6. Step 3 — First login

1. Open `http://localhost:3080` in your browser.
2. Click **Sign up**, create an admin user with any local email and password. (LibreChat allows local registration by default unless `ALLOW_REGISTRATION=false` was set — verify in `.env`.)
3. After login, in the model selector at the top of the chat, pick the **Anthropic** endpoint and the **`claude-sonnet-4-6-20260101`** (or current Sonnet 4.6) model.

`[verify]` — exact model ID slug for Sonnet 4.6 as exposed by LibreChat's Anthropic endpoint. Check the model dropdown; if 4.6 is not listed, LibreChat may need its model registry updated. Sonnet 4.5 or 4.7 are acceptable substitutes for this functional test.

---

## 7. Step 4 — Verify anonymisation end-to-end

Open a second terminal window and stream the Grepture container logs:

```bash
docker logs -f grepture
```

Now send three prompts via the LibreChat UI. For each, confirm in the Grepture log that the **inbound** body contains the raw value and the **outbound** body (sent to `api.anthropic.com`) contains the tokenised placeholder.

### 7.1 Prompt 1 — round-trip sanity

In LibreChat, send:

```
What is 2+2?
```

**Expected:** Grepture logs show inbound and outbound bodies that are effectively identical (no detection fired). The LibreChat UI shows a model response. If this works, the wiring is correct.

### 7.2 Prompt 2 — single-entity (UK NI number)

In LibreChat, send:

```
My National Insurance number is QQ123456C. Please summarise what that identifies.
```

**Expected:** Grepture log shows inbound body containing `QQ123456C`, outbound body containing a placeholder like `[NI_1]` or similar. The model's response in LibreChat UI should still mention the NI number in cleartext — that is the reversal step working on the response path.

`[verify]` — `QQ` is a real reserved/test prefix for NI numbers and may or may not match a stricter NI regex. If the regex in `rules.json` rejects it, substitute a syntactically real-looking but fake NI such as `AB123456C`.

### 7.3 Prompt 3 — multi-entity (name + sort code + account number)

In LibreChat, send:

```
Please draft a one-line acknowledgement letter to Sarah Johnson confirming
receipt of the payment to sort code 12-34-56 account number 87654321.
```

**Expected:** Grepture log shows inbound body containing `Sarah Johnson`, `12-34-56`, `87654321`. Outbound body contains tokens like `[PERSON_1]`, `[SORT_1]`, `[ACCT_1]`. Model response in LibreChat UI contains all three real values restored.

### 7.4 Side-by-side verification

Grepture writes one JSON object per request to stdout. The pedagogically important fields:

| Field | Meaning |
|---|---|
| `request_body` | The payload **as forwarded to Anthropic** (tokenised if rules fired) |
| `original_request_body` | The payload **as received from LibreChat** (raw, with PII in cleartext). `null` if no rules fired. |
| `rules_applied` | Array of rule names that matched. Empty `[]` means no rules fired. |
| `target_url` | Upstream destination (should be `https://api.anthropic.com/v1/messages`) |
| `status_code` | HTTP status from Anthropic |
| `prompt_tokens` / `completion_tokens` | Anthropic's usage counts |

Pull the relevant fields for the most recent POST with `jq`:

```bash
docker logs grepture --tail 50 2>&1 | \
  jq 'select(.method == "POST") |
      {rules_applied,
       original_request_body,
       request_body,
       target_url,
       status_code}' | tail -60
```

For each test prompt: confirm `rules_applied` is non-empty, `original_request_body` carries the raw PII, and `request_body` carries the tokenised placeholders (`{{NI_xxx}}`, `{{PERSON_xxx}}`, etc.).

### 7.5 Friendlier log views (optional)

Three options, easiest first:

**(a) Docker Desktop's built-in log viewer (zero install).** Click the `grepture` container in Docker Desktop → Logs tab. Has search, pause, and auto-scroll. Works but is one-line-per-event with no JSON pretty-printing.

**(b) Filtered colour `jq` tail (terminal, one command).** Real-time, colour-coded, focuses on the pedagogically relevant fields:

```bash
docker logs grepture -f --tail 0 2>&1 | \
  jq -C 'select(.method == "POST") |
         {time: .duration_ms,
          status: .status_code,
          rules: .rules_applied,
          raw: (.original_request_body[0:150] // "no rule fired"),
          sent: .request_body[0:150]}'
```

**(c) Dozzle (web UI, best for showing prospects).** Single-container, no config, real-time log streaming with search and multi-container side-by-side view:

```bash
docker run -d --name dozzle \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -p 8888:8080 \
  amir20/dozzle:latest
```

Then open `http://localhost:8888` and pick `grepture` from the sidebar. Pin `librechat-api` alongside it to watch the full request→tokenise→response loop in one screen. This is the demo-friendly path for FS prospects.

---

## 8. Step 5 — Observability sanity check (egress proof)

This is the "show to a prospect" demo. Use `mitmproxy` to capture and visually inspect the HTTPS bytes leaving your Mac toward `api.anthropic.com` and confirm only tokenised content egresses.

### 8.1 Install mitmproxy

```bash
brew install mitmproxy
```

### 8.2 Start mitmproxy in transparent mode

```bash
mitmproxy --listen-port 8080 --set block_global=false
```

### 8.3 Route the Grepture container's egress through mitmproxy

Three options, in order of preference:

1. **Set `HTTPS_PROXY` on the Grepture container** by recreating it with `-e HTTPS_PROXY=http://host.docker.internal:8080` and importing the mitmproxy CA into the container's trust store. This is the cleanest but requires container access.
2. **System-wide proxy** on macOS (System Settings → Network → Advanced → Proxies → HTTPS Proxy = `127.0.0.1:8080`). Simpler but captures all Mac egress.
3. **Charles Proxy** as a graphical alternative — `brew install --cask charles` — same SSL-intercept workflow.

`[verify]` — mitmproxy CA installation on Mac (`~/.mitmproxy/mitmproxy-ca-cert.pem` added to the system keychain and trusted) is a one-time setup. For container egress capture, the Grepture image must also trust the CA — confirm by mounting the cert and adding to `/etc/ssl/certs/` in the container, or by setting `SSL_CERT_FILE` env var. This is the highest-friction step in the runbook; budget 20–30 minutes.

### 8.4 Demonstrate

With mitmproxy running and capturing, re-send Prompt 3 from §7.3. In the mitmproxy console, locate the `POST https://api.anthropic.com/v1/messages` request and inspect the JSON body. Confirm visually:

- `Sarah Johnson` does **not** appear in the request body.
- `12-34-56` does **not** appear.
- `87654321` does **not** appear.
- Placeholders (`[PERSON_1]`, `[SORT_1]`, `[ACCT_1]` or similar) **do** appear.

This is the screen to capture for the prospect demo.

---

## 9. Step 6 — Teardown

### 9.1 Stop both stacks

```bash
cd ~/dev/arch-a-test/librechat
docker compose down

cd ~/dev/arch-a-test/grepture
docker compose down 2>/dev/null || docker rm -f grepture
```

### 9.2 Remove data volumes (clean slate for re-test)

```bash
cd ~/dev/arch-a-test/librechat
docker compose down -v

cd ~/dev/arch-a-test/grepture
docker compose down -v 2>/dev/null || true
```

### 9.3 Remove everything

```bash
rm -rf ~/dev/arch-a-test
docker image rm grepture-proxy 2>/dev/null || true
docker image prune -f
```

---

## 10. What this runbook does NOT cover

| Out-of-scope item | Reference |
|---|---|
| MCP Gateway and agentic flows | `specs/reference-architecture-a.md` §2.5, §3.4, §3.4.1 (Siemens worked example) |
| Multi-user SSO / OIDC / LDAP | `specs/reference-architecture-a.md` §2.9, §5.2 |
| Production deployment hardening (TLS termination, secrets manager, container security) | `specs/reference-architecture-a.md` §9.2 |
| Fail-closed behaviour testing (proxy unreachable → submission blocked) | `specs/reference-architecture-a.md` §8 |
| Audit Aggregator integration (SIEM) | `specs/reference-architecture-a.md` §2.8, §5.2 |
| Vocabulary Service as a centralised distributable | `specs/reference-architecture-a.md` §2.3 |
| Reversal Map escrow for high-stakes classes | `specs/reference-architecture-a.md` §2.4 |
| Bypass Control enforcement (MDM / egress proxy / EDR) | `specs/reference-architecture-a.md` §6, §6.1, §6.2 |
| File-upload anonymisation | `specs/reference-architecture-a.md` §3.2, §4 row G2 |
| URL fetch+anonymise | `specs/reference-architecture-a.md` §3.3, §4 row G3 |

A real Pilot engagement deploys each of the above. This runbook proves only the central reversible-tokenisation chokepoint works on a single Mac, which is the artefact most worth demonstrating to a sceptical FS prospect.

---

## 11. Known gotchas / verify-flags

### 11.1 Items flagged inline above

Each `[verify]` flag in §4–§8 marks a place where the official docs were silent, ambiguous, or where this runbook has made a working assumption. Resolve them on first execution and update this file. The flags are concentrated in:

- ~~§4.2 — Grepture upstream API key handling (env var vs per-request header)~~ — **resolved 2026-05-20:** upstream Anthropic key is forwarded per-request via the standard `x-api-key` header (no env var on the Grepture side stores it). An undocumented `GREPTURE_ANTHROPIC_TARGET` env var pins the upstream target URL (default `https://api.anthropic.com`).
- ~~§4.3 — `rules.json` exact schema~~ — **resolved 2026-05-20:** schema is a bare array of rule objects (not `{rules:[…]}`); detection is action-based (`redact_pii` regex or `ai_detect_pii` NER); categories are a closed set from `src/types.ts`; reversible tokenisation requires `mode: "mask_and_restore"`. UK-specific identifiers need `find_replace` or a custom plugin.
- ~~§4.4 — `docker-compose.yml` vs `Dockerfile`-only in repo~~ — **resolved 2026-05-20:** no default compose file; build from Dockerfile. A `docker-compose.cloud.yml` exists but references a private ghcr.io image.
- ~~§4.5 — health-check endpoint path~~ — **partially resolved 2026-05-20:** bare `GET /` returns `401` when auth is on (liveness pass); exact health endpoint still TBD.
- ~~§5.2 — `ANTHROPIC_REVERSE_PROXY` integration mode (direct vs header-shim)~~ — **resolved 2026-05-20:** Grepture's undocumented `/anthropic/<grepture-key>/*` BYOK route handles LibreChat-style reverse-proxy clients natively. No shim needed.
- §5.3 — Apple Silicon MongoDB override still required
- §6 — exact Sonnet 4.6 model slug
- §7.2 — NI number test value vs regex strictness
- ~~§7.4 — Grepture log key names for inbound/outbound bodies~~ — **resolved 2026-05-20:** JSON-per-line with `original_request_body` (raw, pre-tokenisation) and `request_body` (forwarded, post-tokenisation), plus `rules_applied` as the array of matching rule names. §7.5 added with Docker Desktop / jq / Dozzle viewer options.
- §8.3 — mitmproxy CA trust in the Grepture container

### 11.2 Likely-to-bite items

**Docker Desktop port conflicts.** `3080` is uncommon but `4001` collides with several dev tools. If `docker compose up` fails with a port-in-use error, either kill the conflicting process or change `PORT` in `grepture/.env` and the corresponding `ANTHROPIC_REVERSE_PROXY` URL in `librechat/.env`.

**M-series vs Intel image tags.** LibreChat's MongoDB override (§5.3) is the documented Apple Silicon workaround. Grepture's image must be either multi-arch or built locally. The `docker build -t grepture-proxy .` path in §4.4 builds on your local arch and avoids the issue.

**`host.docker.internal` from LibreChat container.** The reverse-proxy URL in §5.2 uses `host.docker.internal:4001`, not `localhost:4001`. From inside the LibreChat API container, `localhost` is the container itself; `host.docker.internal` is the Mac host. If LibreChat logs show connection-refused to Grepture, this is the first thing to check.

**Grepture upstream key plumbing.** The single largest integration risk: if Grepture only supports the per-request `X-Grepture-Auth-Forward` header model, LibreChat will not natively inject that header alongside `ANTHROPIC_REVERSE_PROXY`. The workaround is a 10-line nginx or Caddy shim container that adds the two custom headers before passing to Grepture. Worth scoping this risk explicitly with the Grepture maintainers before sinking time into a shim.

**Anthropic API key on real spend.** Every test prompt costs real money. Use a Team-tier key on a budget-capped project. Sonnet 4.6 at ~$3/MTok in + $15/MTok out makes a 10-prompt test session sub-dollar, but a runaway agentic loop in a future MCP-enabled variant could spike fast.

**`ALLOW_REGISTRATION`.** LibreChat's `.env.example` may set `ALLOW_REGISTRATION=true` or `false` depending on the version cloned. If sign-up at §6 fails, set `ALLOW_REGISTRATION=true` in `librechat/.env` and `docker compose restart api`.

**Two `.env` files, two namespaces.** This runbook has you maintaining two separate `.env` files (`~/dev/arch-a-test/grepture/.env` and `~/dev/arch-a-test/librechat/.env`). Both contain secrets. Add `~/dev/arch-a-test/` to your `.gitignore` machine-wide if you have one, or simply do not source-control this directory.

---

## 12. Solo variant note

The Solo variant of this runbook (Cherry Studio desktop client + Grepture, no LibreChat, no Docker for the chat UI) will be authored separately as `docs/test-runbooks/solo-mac-test.md`. The Grepture half of that runbook will mirror §4 here; the Chat Frontend half will diverge significantly because Cherry Studio is a native macOS application configured via a GUI rather than via env vars.

---

## Change log

- **v0.1 (2026-05-20)** — Initial draft. Pilot-tier (LibreChat + Grepture + Anthropic API) end-to-end on a single Mac. Verified env var names against `docs.librechat.ai` and `github.com/grepture/proxy` README. Open items flagged as `[verify]` in §11.1.
