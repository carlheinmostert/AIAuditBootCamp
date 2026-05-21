# Reference Architecture A — Brokered Chat with Optional Agentic Tool Calls via MCP

**Version:** v0.8 (Draft, 2026-05-21)
**Status:** Methodology IP. Vendor-neutral. Specifies the architecture, not the products that fill it.
**Owner:** AI Audit Boot Camp methodology
**Companion documents:** [content-gateway-specification.md](content-gateway-specification.md), [reference-architecture-b.md](reference-architecture-b.md) *(forthcoming)*, [capability-watchlist.md](capability-watchlist.md) *(forthcoming)*

---

## 1. Overview

### 1.1 What this architecture is

Reference Architecture A is the methodology's recommended composition for satisfying the Content Gateway Specification when the Client's sanctioned AI use does **not** require per-user-workstation filesystem agency, native desktop-application orchestration, or other Architecture B-specific capabilities (see §10).

**Defining property:** every submission to the LLM passes through a single architectural chokepoint — the Anonymisation Proxy — which performs reversible tokenisation, applies class-conditional policy, and produces a centralised audit record. Claude Desktop direct use is prohibited by Bypass Control.

### 1.2 When to choose Architecture A

Choose Architecture A when:

- The Client's Use Case Inventory does not include cases requiring per-user-workstation filesystem agency, native desktop-app orchestration, scheduled background tasks with strong audit evidence, or vendor-attested certification of the chat UI software itself.
- The Client values centralised audit, single chokepoint control, and provider-agnosticism over native Claude Desktop UX.
- The Client can enforce Bypass Control (Standing Order at Solo; MDM at Mid/Enterprise).

Choose Architecture B instead when any of the above conditions inverts. The Plan's Use Case Inventory drives the choice per use case; a Client may run both architectures in parallel for different sets of Use Cases.

### 1.3 Architecture diagram

![Architecture A — Brokered Chat with MCP](diagrams/architecture-a.svg)

*Diagram file: [`specs/diagrams/architecture-a.svg`](diagrams/architecture-a.svg). Self-contained SVG, deck-ready, client-shareable.*

---

## 2. Components (Roles)

Each component is a **role**, not a product. The Technology Fill section (§7) names current candidate products per role; the roles themselves are stable.

### 2.1 Chat Frontend

**Role.** The user-facing application through which the operator interacts with the LLM. Provides chat, file upload, conversation history, multi-user authentication (Pilot+), and audit-friendly logging. Configured to talk to the Anonymisation Proxy rather than the LLM provider directly.

**Profile-specific requirements:**
- **Solo:** Single-user desktop client acceptable. Anthropic-protocol custom-endpoint support mandatory.
- **Pilot:** Multi-user with SSO/OIDC/LDAP. Per-entity access controls. Audit log accessible by Compliance.
- **Enterprise:** SCIM provisioning. RBAC roles + groups. Three-level audit verbosity (metadata / request / request+response). SIEM-friendly log output.

**Gateway capability contribution:** G1 paste (catches), G2 file upload (catches), G3 URL handling (catches; coordinates with Proxy for fetch), G5 MCP request initiation, G6 L4 human checkpoint (renders), G7 reversal application (renders reversed output to user).

### 2.2 Anonymisation Proxy

**Role.** The hot-path proxy through which every LLM request passes. Performs the detection stack (G6 L1–L3), applies reversible tokenisation, manages reversal map handling per class, and produces a per-request audit record.

**Profile-specific requirements:**
- **Solo:** Self-hosted on operator's machine or trusted infrastructure. L1 + L2 minimum; L3 optional.
- **Pilot:** Self-hosted or sanctioned cloud (residency-compliant). L1 + L2 + L3 for high-stakes classes. Centralised Vocabulary subscription.
- **Enterprise:** Self-hosted in VPC or sanctioned cloud. Full L1–L4 stack. SIEM integration mandatory. Reversal Escrow integration for high-stakes classes.

**Gateway capability contribution:** G1 paste interception (applies), G2 file content redaction (applies to text-extracted file content), G3 URL fetch+anonymise (applies if URL handler enabled), G6 detection layers L1/L2/L3 (runs), G7 reversal map maintenance (owns), G8 per-request audit (produces), G10 class-conditional behaviour (executes).

### 2.3 Vocabulary Service

**Role.** Authoritative source for detection patterns. Maintains the Generic Vocabulary + Client-specific additions. Versioned. Distributes patterns to the Anonymisation Proxy and MCP Gateway.

**Profile-specific requirements:**
- **Solo:** Local JSON config file maintained by the Owner. No distribution machinery.
- **Pilot:** Lightweight central service. Distributes to endpoints on update. Owner role at Client (typically Compliance Officer).
- **Enterprise:** Production-grade service with telemetry ingestion (Proxy reports L1 misses caught by L2/L3), quarterly review cadence, audit-trail of pattern changes.

**Gateway capability contribution:** G9 Vocabulary management (owns).

**Grepture-specific posture note.** Grepture's Vocabulary management surface differs sharply by tier. OSS is `rules.json` + plugin SDK only, with custom patterns confined to one-way `find_replace` actions or a custom-built plugin. Cloud (Pro+) exposes a managed rules UI plus reversible custom regex without requiring plugin code.

### 2.4 Reversal Map Storage

**Role.** Holds the placeholder→original mappings for the current and (for high-stakes classes) past sessions. Encrypted at rest. Access-controlled. Class-conditional lifecycle: ephemeral for routine classes, escrowed for high-stakes.

**Profile-specific requirements:**
- **Solo:** OS-native secure storage (macOS Keychain / Windows Credential Manager). Ephemeral only.
- **Pilot:** OS-native local + escrow for high-stakes (centralised, encrypted, named-role access).
- **Enterprise:** Vault-grade escrow with deterministic tokenisation, role-based detokenisation, full retrieval audit.

**Gateway capability contribution:** G7 reversal map (storage layer).

### 2.5 MCP Gateway (Agentic path only)

**Role.** Sits between the Chat Frontend and the MCP Server Pool. Filters MCP responses through the same detection stack as the Anonymisation Proxy. Enforces the MCP allowlist. Produces per-call audit.

**Profile-specific requirements:**
- **Solo:** Optional; many Solo workflows do not use MCP. If used, lightweight gateway co-resident with the Chat Frontend.
- **Pilot:** Required if MCP is enabled. Centralised. Audit feeds Aggregator.
- **Enterprise:** Required if MCP is enabled. Integrated with Identity Provider for per-user MCP authorisation.

**Gateway capability contribution:** G5 MCP response interception (owns), G6 detection on MCP responses, G8 MCP-call audit, G9/G10 inherits.

### 2.6 MCP Server Pool

**Role.** The set of tools the agent may call. Filesystem, code interpreter (sandboxed), email/calendar/tracker connectors, browser automation, etc. Each MCP server is a separately-sanctioned tool with its own credentials and audit boundary.

**Important constraint.** The Filesystem MCP server operates on the *MCP server's* file environment (typically a shared Docker volume or mounted store), **not on the user's laptop filesystem**. This is the genuine difference between Architecture A's filesystem capability and Architecture B's. For shared-team file work this is fine; for per-user laptop file work, Architecture A does not equate to Cowork.

**Profile-specific requirements:**
- **Solo:** Minimal MCP allowlist; typically Code Interpreter only.
- **Pilot:** Curated allowlist defined in Phase 1.
- **Enterprise:** Allowlist governed by formal change-control; each MCP server treated as an ICT third-party (M-22).

**Gateway capability contribution:** G4 filesystem access (provides MCP-side filesystem capability; **not equivalent to user-laptop filesystem**), G5 MCP capability provision, with all responses subject to MCP Gateway redaction.

### 2.7 LLM Provider API

**Role.** The Anthropic Messages API (or equivalent Anthropic-protocol endpoint, e.g., AWS Bedrock Claude, Azure-hosted Claude). The Client's Team or Enterprise contractual tier determines available controls (zero-data-retention, regional endpoints, data residency).

**Profile-specific requirements:**
- **Solo:** Team tier minimum (for ZDR + DPA).
- **Pilot:** Team tier minimum; Enterprise tier recommended where SSO/audit controls are valued.
- **Enterprise:** Enterprise tier or Bedrock/Azure-hosted Claude with the Client's existing cloud security model.

**Gateway capability contribution:** Terminal — the destination, not a Gateway capability itself.

### 2.8 Audit Aggregator

**Role.** Receives audit events from Chat Frontend, Anonymisation Proxy, MCP Gateway, Identity Provider, and (where applicable) the LLM Provider. Normalises to a common schema. Feeds the Client's existing SIEM.

**Profile-specific requirements:**
- **Solo:** Single local file on the operator's machine (e.g., SQLite). No aggregation infrastructure.
- **Pilot:** Light SIEM (Datadog, Elastic) with retention matched to record-keeping policy.
- **Enterprise:** Integration with firm's existing SIEM (Splunk, Sentinel, Purview). Tamper-evident records.

**Gateway capability contribution:** G8 audit log (aggregation layer).

### 2.9 Identity Provider (Pilot+)

**Role.** Authenticates users to the Chat Frontend. Provides identity context for audit events. Governs per-user MCP authorisation.

**Profile-specific requirements:**
- **Solo:** N/A.
- **Pilot:** Existing Client IdP (Okta, Entra ID, Google Workspace) via OIDC/SAML.
- **Enterprise:** Existing Client IdP with SCIM provisioning, group claims, conditional access policies.

**Gateway capability contribution:** Identity context underpinning G8 audit (per-user attribution).

### 2.10 Bypass Control (load-bearing)

**Role.** Ensures the Chat Frontend is the *only* sanctioned path to the LLM. Without this, the architecture is a paper control — operators can simply open Claude Desktop and route around everything.

**Profile-specific requirements:**
- **Solo:** Owner's Standing Order. Owner does not install Claude Desktop, or having installed it, commits not to use it for any sanctioned content. Owner self-attests at engagement start and quarterly thereafter.
- **Micro:** Same as Solo; each operator signs.
- **Small/SME:** IT does not deploy Claude Desktop to issued machines. AUP makes direct use prohibited. Periodic attestation by line manager.
- **Mid/Enterprise:** MDM enforcement — Claude Desktop installation blocked on managed devices; `claude.ai` web access controlled at network layer (e.g., via Netskope or similar SSE). User-attested where managed devices coexist with BYOD policy.

**Gateway capability contribution:** Architectural prerequisite, not a Gateway capability. Without Bypass Control, every G1–G10 protection is defeatable by opening Claude Desktop.

---

## 3. Data Flows

### 3.1 Chat-request flow (paste / direct input)

1. Operator pastes or types content into Chat Frontend.
2. Frontend sends to Anonymisation Proxy via HTTPS using the Anthropic Messages API protocol.
3. Proxy runs L1 → L2 → (L3 if class triggers) on the content.
4. Detected entities replaced with placeholders. Reversal map updated in Reversal Map Storage.
5. L4 human checkpoint: Frontend presents anonymised content to operator (mandatory above DS-01 Public).
6. On operator confirmation, Proxy forwards anonymised request to LLM Provider API.
7. LLM response streamed back through Proxy.
8. Proxy reverses placeholders using Reversal Map.
9. Reversed response delivered to Frontend; rendered to operator.
10. Proxy emits audit event to Audit Aggregator.

### 3.2 File-upload flow

1. Operator uploads file via Chat Frontend.
2. Frontend extracts text content (within its capability) OR sends the file binary to the Proxy.
3. Proxy runs detection stack on extracted text or on a derived text representation (OCR if image/PDF).
4. Detected entities replaced; reversal map updated.
5. Anonymised text content sent to LLM Provider API.
6. Response reversed and delivered as in §3.1.

**Caveat.** File handling differs sharply across Chat Frontend candidates. Some (LibreChat, Open WebUI) extract text and route it through the API path where the Proxy can intercept. Others send the file binary directly to the LLM API endpoint, bypassing text-level detection. The Technology Fill (§7) must verify file-upload routing per candidate before recommending.

### 3.3 URL flow

1. Operator pastes content containing a URL into Chat Frontend.
2. Frontend either (a) sends the content as-is to the Proxy (which inspects for URLs and either fetches and anonymises locally before forwarding, or blocks with operator prompt); OR (b) intercepts the URL at the UI layer, prompts the operator to fetch+anonymise via a separate tool.
3. Anonymised content is then submitted via the normal flow.

**Honest acknowledgement.** As of 2026-05-18, no off-the-shelf Anonymisation Proxy (including Grepture) documents URL fetch+anonymise as a feature. Operator-discipline backstop applies: AUP requires the operator to fetch+anonymise locally before submission.

### 3.4 MCP / agentic flow

The MCP Gateway is a **bi-directional translation membrane** between the LLM (which only sees anonymised tokens) and the MCP server (which operates on real data inside the firm's trust boundary). On the inbound leg it **reverses** tokens to real values; on the outbound leg it **anonymises** real values to placeholders. Per the Gateway Specification G5 (v0.2+).

**Step-by-step:**

1. Operator initiates a task in Chat Frontend that triggers tool use.
2. Frontend sends the request to the Anonymisation Proxy; Proxy tokenises any sensitive content (e.g., organisation names, person names) per the active Vocabulary and Data Sensitivity Matrix.
3. LLM (via Proxy) determines a tool to call; emits MCP tool-call payload containing tokens.
4. **Inbound translation:** MCP Gateway intercepts the tool-call payload; reverses tokens to real values using the shared reversal map; forwards the now-real-valued call to the targeted MCP server in the MCP Server Pool.
5. MCP server executes against real firm data and returns a response containing real values.
6. **Outbound translation:** MCP Gateway runs the detection stack (L1–L4, in parity with the Anonymisation Proxy) on the response; substitutes detected entities with placeholders and updates the shared reversal map with any new entities first surfaced by the tool response.
7. Anonymised response returned to the agent loop via Proxy.
8. Agent loop continues; final response reversed by the Proxy and delivered to the operator.
9. Audit events emitted at each step (inbound and outbound separately, plus the reversed-call entry to the reversal-map audit trail).

### 3.4.1 Worked example — "List my meetings this month with Siemens"

A concrete illustration of how the architecture handles agentic queries against a sanctioned Calendar MCP server.

| # | Step | Content at this point |
|---|---|---|
| 1 | User types in Chat Frontend | `"List all my meetings this month with Siemens"` |
| 2 | Chat Frontend → Anonymisation Proxy | Same text |
| 3 | Proxy detects "Siemens" → substitutes; reversal map updated: `[ORG_1] = Siemens` | `"List all my meetings this month with [ORG_1]"` |
| 4 | Proxy → LLM Provider API | Anonymised query |
| 5 | LLM emits tool call to Calendar MCP | Tool call payload: `calendar.search({query: "meetings with [ORG_1]"})` |
| 6 | Tool call routed via Proxy → MCP Gateway | Payload still tokenised |
| 7 | **MCP Gateway reverses `[ORG_1] → Siemens`** using the shared reversal map | Tool call now: `calendar.search({query: "meetings with Siemens"})` |
| 8 | MCP Gateway → Calendar MCP server | Real query with real entity name |
| 9 | Calendar MCP queries firm's actual calendar; returns real meeting data | `[{title: "Q3 Strategy with Siemens", attendees: ["Sarah Johnson", "Carl M", "John Smith"], date: "2026-05-22", …}]` |
| 10 | Calendar MCP → MCP Gateway | Real data with real names |
| 11 | **MCP Gateway anonymises the response**; new entities added to reversal map: `[PERSON_2] = Sarah Johnson`, `[PERSON_3] = John Smith` | `[{title: "Q3 Strategy with [ORG_1]", attendees: ["[PERSON_2]", "Carl M", "[PERSON_3]"], …}]` |
| 12 | MCP Gateway → LLM (via Proxy) | Anonymised response |
| 13 | LLM produces summary using only tokens | `"You have 3 meetings with [ORG_1] this month: Q3 Strategy on May 22 with [PERSON_2] and [PERSON_3], …"` |
| 14 | Proxy reverses all tokens on the way back to the user | Final user-facing answer: `"You have 3 meetings with Siemens this month: Q3 Strategy on May 22 with Sarah Johnson and John Smith, …"` |

**Trust boundary implication.** The Calendar MCP operates on real data because it must — that is its job. The firm's existing trust posture for the calendar system applies; the MCP server inherits it. What the architecture protects against is the *LLM provider* (outside the firm's trust boundary) ever seeing real entity values. The MCP Gateway is the explicit translation membrane between the two.

**Why this matters in the deck.** The first sharp question a CCO or CTO will ask is *"if you anonymise the query, how does the tool actually find anything?"* The worked example is the answer. It should be a dedicated callout slide.

---

## 4. Gateway Capability Coverage Matrix

Cross-reference of the Gateway Specification's G1–G10 capabilities against Architecture A's components. The cell content states *which component(s) realise the capability* in Architecture A.

| Capability | Realised by | Architecture A coverage |
|---|---|---|
| **G1 Text paste interception** | Chat Frontend + Anonymisation Proxy | ✓ Strong — paste flows through Frontend → Proxy → LLM |
| **G2 File upload interception** | Chat Frontend (text extraction) + Anonymisation Proxy | ◐ Depends on Frontend's text-extraction behaviour; some Frontends send binaries directly. **Verify per Technology Fill candidate.** |
| **G3 URL fetch+anonymise** | Chat Frontend (handler) or Anonymisation Proxy (URL detection + fetch) | ✗ No off-the-shelf product as of 2026-05-18. Operator-discipline backstop. |
| **G4 Agentic filesystem read** | MCP Server Pool (Filesystem MCP) | ◐ **MCP-side filesystem, not user-laptop filesystem**. Not equivalent to Architecture B's coverage. |
| **G5 MCP response interception** | MCP Gateway | ✓ When MCP Gateway deployed; ◐ Solo without MCP Gateway |
| **G6 Multi-layer detection** | Anonymisation Proxy (L1–L4) | ✓ L1 + L2 always; L3 class-gated; L4 at Frontend |
| **G7 Reversal map** | Anonymisation Proxy + Reversal Map Storage | ✓ Strong — Architecture A's natural strength; class-conditional handling clean |
| **G8 Audit log** | Audit Aggregator (collects from all components) | ✓ Strong — single chokepoint produces clean centralised audit |
| **G9 Vocabulary management** | Vocabulary Service | ✓ Profile-scaled |
| **G10 Class-conditional behaviour** | Anonymisation Proxy + MCP Gateway (policy execution) | ✓ Policy applied at chokepoints |

**Net assessment.** Architecture A satisfies the Gateway Specification fully for G1, G6, G7, G8, G9, G10. Partially for G2 (Frontend-dependent), G5 (Solo can omit MCP Gateway). Weak for G3 (market gap), G4 (different from user-laptop semantics, not necessarily a defect — depends on Use Case).

### 4.5 Use Case Suitability — Echo-back vs Reasoning-about

Architecture A's reversible tokenisation handles **echo-back** Use Cases cleanly but cannot handle **reasoning-about** Use Cases. This is a structural limitation, not a tuning question — no `rules.json` change, no NER model upgrade, no policy refinement resolves it. Use Cases that require the model to reason about PII values must route through Architecture B (local model with direct access to cleartext) or a different pattern. This applies regardless of Firm-Size Profile.

The two Use Case shapes:

- **Echo-back Use Case.** The model reproduces tokenised entities verbatim in its response. The Anonymisation Proxy's `mask_and_restore` restores the placeholders to cleartext on egress to the client, yielding a clean round-trip. Examples: drafting an email to a named contact, writing a reply about a known matter, summarising a record where the entities are mentioned but not analysed. Architecture A handles these cleanly.
- **Reasoning-about Use Case.** The model must inspect, classify, or reason about the actual values of entities — not merely echo them. The model sees only `pii_xxx` / `ner_xxx` placeholders and cannot meaningfully answer. Examples: "is this email from a sanctioned domain?", "is this a UK or US phone number?", "find duplicate contacts in this list", or asking the model to perform PII detection or anonymisation (which the gateway has already done, blindly to the model). Architecture A *cannot* serve these.

| Use case shape | Example | Architecture A? |
|---|---|---|
| Echo-back | "Draft an email to John at \<email\> about the Q3 review." | ✓ Yes — `mask_and_restore` round-trips cleanly |
| Echo-back | "Summarise this contact record for my notes." | ◐ Partial — names/identifiers echo back, but values the model is asked to *describe* (e.g., address line content) are placeholder-only |
| Reasoning-about | "Is this email from a sanctioned domain?" | ✗ No — model sees `pii_email_1`, cannot inspect the domain |
| Reasoning-about | "Is this a UK or US phone number?" | ✗ No — model sees `pii_phone_1`, cannot inspect the country code |
| Reasoning-about | "Find duplicate contacts in this list." | ✗ No — model sees opaque placeholders, cannot compare values |

The [[use-case-inventory]] in the methodology should now carry an explicit shape column (Echo-back / Reasoning-about / Mixed) for chat-UI Use Cases. Mixed Use Cases — those combining echo-back work with even one reasoning-about step — must be treated as Reasoning-about for routing decisions: the harder constraint dominates, and the whole Use Case routes through Architecture B or a different pattern.

### 4.6 Mode Selection — Tokenisation vs Redaction

The Anonymisation Proxy supports two transformation modes against detected entities: reversible tokenisation (`mask_and_restore`) and irreversible redaction (`redact`). The default for input PII is reversible tokenisation; redaction is the minority case, used only where the category is *policy-prohibited* from leaving the firm in any form (in which case the reversal map itself would be a compliance liability) or where output-side filtering is required to block a category from reaching the user even if the model produces it.

**Modes overview:**

| Mode | What it does | Reversibility | Use when |
|---|---|---|---|
| `mask_and_restore` (with `replacement: "placeholder"`) | Replaces each occurrence with a unique placeholder (e.g. `pii_5de16c82-...`), stores a reversal map, restores cleartext on egress to the client | Yes — round-trip clean | **Default for input PII.** Model sees opaque token, user receives cleartext-restored response |
| `redact` (with `replacement: "placeholder"`) | Replaces with a static string (e.g. `[REDACTED]`). No reversal map. | No | Category is *policy-prohibited* from leaving the firm; the reversal map itself would be a sensitive store |
| `redact` (with `replacement: "hash"`) | Deterministic hash of the value (same input → same hash) | No | You want consistency across requests (e.g. detecting duplicate occurrences) but never need to recover the value |
| `redact` (with `replacement: "mask"`) | Char-mask like `4111-XXXX-XXXX-1111` | No | Display-side obfuscation; rare for a gateway, more for UI-layer rendering |

**Direction × mode:**

| Direction | Default mode | Rationale |
|---|---|---|
| Input (Chat Frontend → model) | `mask_and_restore` | Echo-back use cases work; user receives useful responses |
| Output (model → Chat Frontend), default categories | (no rule needed — restoration happens automatically) | The reversal map already restores tokens on egress |
| Output (model → Chat Frontend), prohibited categories | `redact` | If the model regurgitates a prohibited category that wasn't tokenised inbound (e.g. PHI in a finance firm), block it from reaching the user |

**Decision rule (one sentence).** Use `mask_and_restore` for input PII by default; use `redact` only for policy-prohibited categories where the reversal map itself would be a compliance liability, or for output-side filtering of categories that shouldn't reach the user even if the model produces them.

The decision binds back to the Use Case Inventory: each Use Case row's Required Mitigations should name the mode explicitly (e.g. `M-Tokenise` vs `M-Redact-Forbidden`) so Compliance reviews can verify the choice at row level rather than inferring it from the rule set. A Use Case routed through Architecture A with a `M-Redact-Forbidden` mitigation on a category the model is supposed to *reason about* is a contradiction the Inventory should surface — that combination forces a routing decision (Architecture B or a different pattern) per §4.5.

---

## 5. Profile-Specific Guidance

### 5.1 Solo Profile

- **Chat Frontend:** Single-user desktop client with custom-endpoint support.
- **Anonymisation Proxy:** Grepture Cloud Pro tier (default) or self-hosted OSS Docker for source-control-required deployments. L1 + L2 (regex + NER); L3 deferred at v1.
- **MCP Gateway:** Typically omitted unless operator uses agentic features.
- **MCP Server Pool:** If any, code interpreter only; no filesystem MCP at Solo.
- **Audit Aggregator:** Local SQLite, producible on demand.
- **Identity Provider:** N/A.
- **Bypass Control:** Owner's Standing Order. Desktop chat-UI topology fine; composite enforcement absent but risk surface small (see §6.1).
- **Honest constraint:** G3 URL handling, G5 MCP, and SIEM integration are minimal or absent. Documented as Plan-level acknowledgments.

### 5.2 Pilot Profile

- **Chat Frontend:** Multi-user with SSO/OIDC. Per-entity access controls.
- **Anonymisation Proxy:** Grepture Cloud Business tier (only tier with zero-retention mode, prompt-injection / toxicity / DLP / compliance detectors, 90-day retention, and Parquet export — every one of which the Pilot Bypass Control + Audit posture needs).
- **Vocabulary Service:** Centralised lightweight service.
- **Reversal Map Storage:** Local for routine + escrow for high-stakes within pilot population.
- **MCP Gateway:** Required if MCP enabled.
- **Audit Aggregator:** Light SIEM (Datadog / Elastic).
- **Identity Provider:** Existing Client IdP via OIDC/SAML.
- **Bypass Control:** IT does not deploy Claude Desktop to pilot population's managed devices; AUP enforces. Web chat-UI topology preferred; desktop topology viable only if firm demonstrates mature MDM + egress proxy + EDR (see §6.1).
- **Pilot duration and graduation triggers defined in the Plan.**

### 5.3 Enterprise Profile

- **Chat Frontend:** Multi-user with SCIM provisioning, RBAC roles + groups, audit verbosity options. Vendor-attested SOC 2 / ISO 27001 preferred where available.
- **Anonymisation Proxy:** Grepture Cloud Custom contract for on-prem-equivalent posture with DPA and 99.99% SLA. The OSS Docker proxy alone does not meet Enterprise audit/RBAC/SIEM requirements. Full L1–L4. SIEM integration mandatory.
- **Vocabulary Service:** Production-grade with telemetry ingestion and quarterly review.
- **Reversal Map Storage:** Vault-grade for escrow; OS-native local for routine.
- **MCP Gateway:** Required. Per-user MCP authorisation via IdP.
- **Audit Aggregator:** Full integration with firm's existing SIEM (Splunk / Sentinel / Purview).
- **Identity Provider:** Existing Client IdP with SCIM and conditional access.
- **Bypass Control:** MDM enforcement — Claude Desktop installation blocked on managed devices; `claude.ai` web access controlled at network layer. Same composite-enforcement layer makes desktop sanctioned-UI topology viable as an alternative to web (see §6.1).

---

## 6. Bypass Control — load-bearing

Without Bypass Control, Architecture A is a paper control. This section is non-negotiable.

The architecture's centralisation of policy at the Anonymisation Proxy creates a single chokepoint that is also a single bypass target. If an operator can simply open Claude Desktop and paste sensitive content directly to Anthropic, the entire architecture's audit, anonymisation, and class-conditional behaviour are silently defeated.

### 6.1 Endpoint Topology and Composite Enforcement

Chat-UI candidates split into two topologies. **Desktop topology** is a per-user install on each workstation (Cherry Studio, Jan); the gateway must be reached over the network from each endpoint. **Web topology** is a central deployment that users reach via the browser (LibreChat, Open WebUI, TypingMind Custom); the gateway sits behind a single server.

Enforceability of the chokepoint is a two-axis question, not a binary. The first axis is **built-in enforcement** — where the gateway chokepoint sits inside the architecture itself: application-layer for desktop topology (each install must be configured, and a user with provider-settings access can in principle leave the sanctioned path), server-layer for web topology (a single outbound chokepoint that no user can edit around without leaving the sanctioned tool). The second axis is **composite enforcement** — whether the firm already runs MDM + corporate egress proxy / DNS filtering + EDR around the endpoint. In firms that do, the chokepoint effectively moves from the application layer to the network layer: direct Anthropic egress is blocked, configuration drift is repaired by MDM, and bypass attempts generate EDR alerts rather than silent egress.

| Topology | Built-in gateway enforcement | Composite enforcement (with MDM + egress proxy + EDR) | Mobile coverage | Honest Profile fit |
|---|---|---|---|---|
| **Desktop** (Cherry Studio, Jan) | Weak — per-endpoint config; user with provider-settings access can leave the sanctioned path | Strong — egress proxy blocks direct Anthropic egress, MDM locks/repairs config, EDR alerts on bypass attempts | None — desktop UIs have no mobile client; operators on phones cannot use the sanctioned tool | Solo (composite absent but risk surface small); Pilot/Enterprise only if mature MDM + egress + EDR demonstrated |
| **Web** (LibreChat, Open WebUI, TypingMind Custom) | Strong by default — single server-side chokepoint; no bypass without leaving the sanctioned tool | Adds depth but not required | Native — same web app loads in iOS Safari and Android Chrome; Add-to-Home-Screen gives an app-like icon; gateway chokepoint and audit trail are identical to desktop browser access | Pilot and Enterprise default |

The Profile mapping that falls out:

- **Solo:** Desktop topology fine. Composite controls typically absent, but the risk surface is small (single operator, owner-attested).
- **Pilot:** Web topology preferred. Desktop topology viable only if the firm explicitly demonstrates mature MDM + egress proxy + EDR coverage.
- **Enterprise:** Web topology preferred. Same composite-enforcement layer that powers Bypass Control (see §6.2) makes desktop sanctioned-UI topology viable as an alternative.

**Mobile note (added 2026-05-20).** Web topology covers mobile clients for free — the central deployment is reachable from iOS Safari and Android Chrome with no per-device wiring, no separate app, and the same server-side gateway chokepoint and audit trail. Desktop topology has no mobile story at all: operators on phones must either fall back to a different tool (which is the bypass channel) or wait until they're back at a workstation. For Clients with material mobile usage (sales, advisors in the field, weekend reading), web topology is the only honest choice regardless of the desktop composite-enforcement story.

### 6.2 Bypass Control Mechanism by Profile

| Profile | Bypass control mechanism | Auditability |
|---|---|---|
| **Solo** | Owner's Standing Order: Claude Desktop not installed, or if installed, never used for sanctioned content. Quarterly self-attestation. | Self-attested; honour system |
| **Micro** | Standing Order signed by each operator. | Co-attestation |
| **Small / SME** | IT does not provision Claude Desktop on issued machines. AUP makes direct use prohibited. | IT inventory + manager attestation |
| **Mid / Enterprise** | MDM blocks Claude Desktop installation on managed devices. Network-layer block of `claude.ai` browser surface where feasible. BYOD policy addresses non-managed devices. | MDM compliance reports; network access logs |

Bypass Control posture is captured in the Plan and reviewed in Phase 6 governance cadence. A Client unwilling or unable to enforce Bypass Control should be steered toward Architecture B (or a hybrid where Architecture B's local Gateway accepts the bypass risk explicitly).

---

## 7. Technology Fill (as of 2026-05-18)

**Versioning notice.** This section is the only part of this document that is highly mutable. Refresh quarterly per the methodology's Product Landscape Refresh. The architecture itself does not change as products evolve; only this section does.

### 7.1 Chat Frontend candidates

| Candidate | Solo | Pilot | Enterprise | Notes |
|---|---|---|---|---|
| **Cherry Studio** (OSS desktop) | ★ recommended | — | — | Native Anthropic-protocol custom endpoint; MCP client; FileSystemServer with manual-approval gates. Country-of-origin caveat for some firms. |
| **Jan** (OSS, AGPLv3) | ★ fallback for country-of-origin concerns | — | — | Solo-only until Jan Server releases. |
| **LibreChat** (OSS MIT) | acceptable | ★ recommended | acceptable | `ANTHROPIC_REVERSE_PROXY` env var. OAuth/OIDC/LDAP. Sandboxed Docker Code Interpreter. MCP via streamable-HTTP. 2026 roadmap includes scheduled tasks. |
| **Open WebUI** (OSS, BSD-3 with revenue-share above 50 users) | — | acceptable | ★ recommended (OSS) | SCIM, RBAC, three-level audit verbosity, SIEM-friendly. **Verify current licence** — terms have changed. |
| **TypingMind Custom** (commercial) | — | acceptable | ★ recommended (cert-required) | SOC 2 Type II vendor-attested. Self-hostable. Cost paid in licensing. |
| **AnythingLLM** | — | — | — | **Disqualified** until GitHub issue #5234 (custom Anthropic base URL) ships. |
| **Big-AGI** | — | — | — | **Disqualified** until MCP ships (request #892 since Nov 2025). |

### 7.2 Anonymisation Proxy candidates

| Candidate | Solo | Pilot | Enterprise | Notes |
|---|---|---|---|---|
| **Grepture Cloud** (Pro/Business/Custom) | ★ recommended | ★ recommended | ★ recommended | EU-hosted (Hetzner DE / Supabase DE / Upstash DE / R2 EU). Reversible custom regex (Pro), centralised audit log, RBAC, OpenTelemetry, AI detectors (Business), zero-retention mode (Business). Pricing: Free / Pro $49/mo / Business $279/mo / Custom contact-sales. See §7.6 for the cloud-vs-OSS capability split. |
| **Grepture OSS Docker** (AGPL-3.0) | acceptable | — | — | Redaction sidecar only — no UI, no audit persistence, no RBAC. Build UI and persistence layer in-house or accept as redaction-only. AGPL §13 source-disclosure obligations attach if a consulting firm runs the OSS proxy for third parties. |
| **LiteLLM + PII layer** (OSS) | acceptable | acceptable | acceptable | LiteLLM proxy + Presidio or PII Shield. More build effort; provider-agnostic. |
| **Build on Presidio** (OSS) | acceptable | — | acceptable | Reference-engine path. Highest control, highest engineering. |
| **DontFeedTheAI** (OSS, FastAPI) | acceptable | — | — | Specifically Claude-targeted; dual-layer detection. |

### 7.3 MCP Gateway candidates

| Candidate | Solo | Pilot | Enterprise | Notes |
|---|---|---|---|---|
| **Obot MCP Gateway** (OSS) | acceptable | ★ recommended | ★ recommended | Only OSS gateway that filters arbitrary MCP request/response with audit. |
| **Strac MCP DLP** (commercial) | — | acceptable | acceptable | Scoped to named connectors (M365, Notion, Salesforce). Not generic. |

### 7.4 Reference compositions

| Profile | Reference composition |
|---|---|
| **Solo (Boot Camp Essentials default)** | Cherry Studio (or Jan) + Grepture Cloud Pro (or OSS Docker if source-control-required) + Anthropic Team tier + local SQLite audit |
| **Pilot** | LibreChat (Docker) + Grepture Cloud Business + Obot MCP Gateway + Anthropic Team/Enterprise + Datadog/Elastic SIEM + Client IdP via OIDC |
| **Enterprise (Boot Camp Bespoke default)** | Open WebUI (or TypingMind Custom for cert) + Grepture Cloud Custom (or LiteLLM+Presidio for self-host-only mandates) + Obot MCP Gateway + Anthropic Enterprise + Splunk/Sentinel + Client IdP with SCIM |

### 7.5 Out of scope for Technology Fill

This document does not pick winners between commercial vs OSS, EU vs US hosting, or specific feature variants. Those are Plan-level decisions driven by the Client's existing stack, compliance posture, and budget. The Vendor Selection Specification artifact (Plan Pack) carries the per-Client scoring.

### 7.6 Grepture Capability Split (OSS vs Cloud)

The methodology's canonical Architecture A anonymisation proxy is Grepture, which ships in two distinct postures with materially different capability surfaces. The Profile recommendations in §5 reflect this split.

| Capability | OSS (Docker) | Cloud (hosted) |
|---|---|---|
| Custom regex with reversible tokenisation (mask_and_restore) | ✗ | ✓ (Pro tier — Find & Replace action with Mode = Mask & Restore; Token Prefix + TTL; confirmed empirically 2026-05-21) |
| Vocabulary / rules management dashboard | ✗ | ✓ |
| Centralised audit log retention | ✗ | ✓ (ClickHouse, 7d/30d/90d by tier) |
| Zero-retention ("zero-data") mode | ? | ✓ (Business tier) |
| Multi-user / teams / RBAC | ✗ | ✓ |
| SIEM / log forwarding via OpenTelemetry | ✗ | ✓ (Pro tier) |
| Reversal-map storage / TTL | ✗ (in-memory) | ✓ (Upstash Redis Frankfurt) |
| Per-endpoint override / routing rules | ? | ✓ |
| Budgets / spend caps | ? | ✓ (Redis-backed, HTTP 402) |
| AI detectors (toxicity / prompt-injection / DLP / compliance) | ✗ | ✓ (Business tier) |
| AI model hosting / NER quality | ✗ (Xenova ONNX in container) | ✓ (Hetzner-hosted) |
| MCP support | ✗ | ✗ |
| OpenAI / Gemini / Cursor / Anthropic provider routes | ✓ | ✓ |
| EU data residency | n/a | ✓ (100% EU: Hetzner DE, Supabase DE, Upstash DE, R2 EU) |

FS prospects considering self-host on AGPL-licensed proxy code should obtain legal review of §13 obligations before deployment. Cloud customers have no AGPL exposure.

---

## 8. Failure Modes

| Failure | Architecture A response |
|---|---|
| Anonymisation Proxy unreachable | Chat Frontend blocks submission (fail-closed); operator alerted; incident logged. |
| Anonymisation Proxy reachable but upstream LLM provider unreachable (Grepture Cloud specific) | Grepture Cloud exposes a configurable **Fallback Mode** on the API Config page with two options: **"Forward request directly"** (fail-open — request bypasses the proxy to the LLM provider) and **"Return error"** (fail-closed — request fails). Per the methodology's chokepoint-must-not-be-bypassable property, set **Fallback Mode = Return error** for Pilot+ Profiles. Trade-off: operator UX is disrupted on Grepture outage; this is the price of a non-bypassable chokepoint. |
| Vocabulary Service stale beyond 30 days | Proxy falls back to last-good Vocabulary; Compliance alerted (Pilot/Enterprise) or Owner notified (Solo). |
| MCP Gateway unreachable | Agentic features unavailable; non-agentic chat still works. Operator notified. |
| Audit Aggregator unreachable | Audit events buffered locally; Proxy continues serving requests; Compliance alerted on backlog growth. |
| Reversal Map lost mid-session | Operator alerted; submission requires explicit override; output cannot be reversed. |
| Bypass detected (operator used Claude Desktop directly) | Detected via Bypass Control mechanism (MDM violation, network log, voluntary disclosure). Incident logged per AUP escalation; operator counselling / sanction per Client's policy. |

---

## 9. Compliance Posture

### 9.1 What Architecture A provides natively

- **Single chokepoint audit trail** — every LLM submission and MCP call traceable to user, session, matter (where applicable), Class detected, anonymisation actions taken.
- **Reversible tokenisation** — sensitive content does not reach the LLM in plaintext; output reversal happens locally.
- **Provider-agnosticism** — the architecture supports switching from Anthropic to another model provider without architectural change. Useful for resilience and procurement leverage.
- **Plaintext stays inside the trust boundary** — if Proxy is self-hosted, no raw content leaves the Client's infrastructure (except the deliberately-tokenised content sent to the LLM).
- **Cloud-tier zero-data mode option (Pro+)** — toggle on the Grepture Cloud API Config page that prevents Grepture from persisting any request/response content; only operational metadata (method, status code, latency, rules applied) is logged. Rules continue to fire in-flight. Confirm tier-functional behaviour before relying on it for regulated workloads.

### 9.2 What needs deployment-layer work

- **Vendor-attested certification of the Chat Frontend software.** OSS candidates disclaim certification; the certification posture is the Client's own deployment (host hardening, ISMS, SOC 2 of the hosting infrastructure). TypingMind Custom is the lone exception with vendor-attested SOC 2 Type II.
- **UK Cyber Essentials Plus** is not commonly held by US-headquartered AI-security vendors as of 2026-05-18. Clients with Cyber Essentials Plus procurement gates should expect self-hosted OSS deployments on Client-controlled infrastructure.
- **Bypass Control enforcement** is a deployment-layer responsibility. Architecture A's compliance posture collapses without it.

### 9.3 Mapped to common control frameworks

The architecture provides operational evidence for:

- **GDPR Art. 32** (security of processing): Anonymisation + audit log + access control.
- **DORA Art. 28** (ICT third-party risk): single Anthropic relationship through one chokepoint; ICT register entry for the Anthropic API only (not multiple chat surfaces).
- **SOC 2 CC family** (logical access, change management, audit): SSO/SCIM, RBAC, audit aggregation provide evidence.
- **FCA SYSC 9** (record keeping): Audit Aggregator captures conversation records.

Mapped controls are documented in the Obligations Mapping for each Engagement.

---

## 10. Capability Watchlist — Signals Affecting Architecture A

The following signals would materially change Architecture A's design or recommendations. The methodology monitors these quarterly via the Product Landscape Refresh. (Full Watchlist in `capability-watchlist.md` — forthcoming.)

| Signal | If it happens | Architecture A impact |
|---|---|---|
| **LibreChat ships first-class scheduled background tasks** | Roadmap 2026 | Closes the scheduled-tasks gap; AnythingLLM workaround no longer needed even after #5234 ships |
| **AnythingLLM #5234 ships (custom Anthropic base URL)** | Open issue, no committed timeline | AnythingLLM becomes a viable Architecture A frontend with native scheduled jobs |
| **Big-AGI ships MCP** | Request #892 since Nov 2025 | Big-AGI becomes viable Architecture A frontend |
| **Open WebUI licence terms restabilise or revert to MIT** | Uncertain | Reduces Enterprise procurement friction |
| **Jan Server (multi-user) releases** | Not yet released | Jan becomes viable for Pilot, not just Solo |
| **Grepture documents file-upload-aware redaction** | Open | Closes G2 partial-coverage gap |
| **Grepture (or competitor) ships URL fetch+anonymise** | Open | Closes G3 market gap |
| **Anthropic Cyber Essentials Plus attestation** | Speculative | Removes a procurement blocker for UK FS and Legal |
| **A commercial vendor consolidates the Chat Frontend + Anonymisation Proxy + MCP Gateway composition into one product** | Speculative | "Composition not product" framing becomes obsolete for Architecture A |
| **MCP Apps extension matures** (announced by Anthropic/OpenAI in Jan 2026) | Active | Closes the Skills/Agent Skills gap that currently differentiates Cowork |
| **LLM provider introduces native token-handling in tool-call routing** (e.g., Anthropic feature where tool calls would never carry raw tokens out and the provider handles the translation server-side) | Speculative | Would simplify Architecture A: the MCP Gateway's inbound-reversal step becomes unnecessary; the agent loop's token-translation dance collapses. Likely accelerates Architecture A adoption further. |

When any of these signals fires, the Technology Fill section is updated, the reference composition recommendations may shift, and the Plan Pack's Vendor Selection Specification template is revised. The architecture itself does not change.

---

## 11. Versioning

- **Document version:** v0.8 (Draft, 2026-05-21)
- **Technology Fill snapshot date:** 2026-05-18
- **Next scheduled Technology Fill refresh:** 2026-08-18 (quarterly cadence per methodology operations)
- **Architecture revision:** triggered only by Capability Watchlist signals that materially change the architecture's component roles; not by Technology Fill changes.

## Change log

- **v0.8 (2026-05-21)** — Empirical confirmation pass on the Grepture Cloud Pro dashboard. **§7.6** capability table row "Custom regex with reversible tokenisation (mask_and_restore)" expanded to record the actual cloud action mechanics: Find & Replace action with **Mode = Mask & Restore**, Token Prefix + TTL fields, confirmed empirically 2026-05-21. **§8 Failure Modes** gains a new row covering Grepture Cloud's configurable **Fallback Mode** on the API Config page (Forward request directly = fail-open vs Return error = fail-closed); methodology recommendation is **Return error** for Pilot+ Profiles per the chokepoint-must-not-be-bypassable property, with the operator-UX trade-off named. **§9.1** gains a Cloud-tier Zero-Data Mode bullet — toggle on the API Config page that prevents persistence of request/response content while rules continue to fire in-flight; tier-functional behaviour to be confirmed before regulated-workload reliance.
- **v0.7 (2026-05-20)** — Grepture cloud-vs-OSS feature split landed across the spec following deep-research pass on grepture.com/docs. **§5 Profile recommendations** updated: Solo defaults to Grepture Cloud Pro (or OSS Docker for source-control-required deployments); Pilot defaults to Grepture Cloud Business (only tier with zero-retention mode, AI detectors, and 90-day retention); Enterprise defaults to Grepture Cloud Custom contract with DPA and 99.99% SLA. **§7.2 Anonymisation Proxy candidates** split into two rows — Grepture Cloud (Pro/Business/Custom) ★ recommended across all Profiles, and Grepture OSS Docker (AGPL-3.0) acceptable for Solo only with AGPL §13 source-disclosure caveat for consulting-firm deployments. New **§7.6 Grepture Capability Split** with the 14-capability table opening the framing that Grepture is open-core SaaS (proxy AGPL-3.0, dashboard proprietary), not a single product.
- **v0.6 (2026-05-20)** — Added **§4.6 Mode Selection — Tokenisation vs Redaction**. Establishes `mask_and_restore` as the default mode for input PII and `redact` as the minority case for policy-prohibited categories (where the reversal map itself would be a compliance liability) or output-side filtering. Includes a modes-overview table (the four placeholder/hash/mask variants), a direction × mode table, and a one-sentence decision rule. Requires each Use Case Inventory row's Required Mitigations to name the mode explicitly (`M-Tokenise` vs `M-Redact-Forbidden`) so Compliance can verify the choice at row level. Surfaces an Inventory contradiction check: `M-Redact-Forbidden` on a category the model must reason about forces a §4.5 routing decision.
- **v0.5 (2026-05-20)** — Added **§4.5 Use Case Suitability — Echo-back vs Reasoning-about**. Names Architecture A's structural limitation explicitly: reversible tokenisation (`mask_and_restore`) round-trips cleanly for echo-back Use Cases (draft an email, write a reply) but cannot serve reasoning-about Use Cases (is this UK phone?, sanctioned domain?, find duplicates). Establishes a binary taxonomy with a Mixed-routes-as-Reasoning-about rule, and requires the Use Case Inventory to carry an explicit shape column for chat-UI Use Cases. Surfaced empirically in the 2026-05-20 Pilot test (contact summarisation showed partial output because the model saw only placeholders for email/phone/address).
- **v0.4 (2026-05-20)** — Added **Mobile coverage** column to the §6.1 topology table and a closing **Mobile note** paragraph. Web topology covers mobile clients natively (iOS Safari, Android Chrome, Add-to-Home-Screen); desktop topology has no mobile story. Surfaces a previously-implicit advantage of the web-topology recommendation for any Client with material mobile usage.
- **v0.3 (2026-05-20)** — Added **§6.1 Endpoint Topology and Composite Enforcement** distinguishing desktop vs web chat-UI topology on the two axes of built-in and composite enforcement (MDM + egress proxy + EDR). Renumbered the existing §6 bypass-control table as **§6.2 Bypass Control Mechanism by Profile**. Updated §5.1–5.3 Bypass Control bullets to reference §6.1.
- **v0.2 (2026-05-18)** — Elaborated **§3.4 MCP / agentic flow** with bi-directional translation semantics and added **§3.4.1 worked example** (Siemens calendar query). Updated diagram (`diagrams/architecture-a.svg`) to show MCP Gateway's bi-directional role, LLM ↔ MCP agent loop, and Reversal Map ↔ MCP Gateway connector. Added Capability Watchlist signal for native LLM-provider token handling. Tracks Gateway Specification v0.2.
- **v0.1 (2026-05-18)** — Initial draft. Component roles, data flows, Profile-specific guidance, Technology Fill snapshot based on May 2026 vendor research, Capability Watchlist signals.
