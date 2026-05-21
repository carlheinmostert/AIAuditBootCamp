# Reference Architecture A — Brokered Chat with Optional Agentic Tool Calls via MCP

**Version:** v0.4 (Draft, 2026-05-19)
**Status:** Methodology IP. Vendor-neutral. Specifies the architecture, not the products that fill it.
**Owner:** AI Audit Boot Camp methodology
**Companion documents:** [capability-catalogue.md](capability-catalogue.md), [reference-architecture-b.md](reference-architecture-b.md) *(forthcoming)*, [capability-watchlist.md](capability-watchlist.md) *(forthcoming)*

---

## 1. Overview

### 1.1 What this architecture is

Reference Architecture A is the methodology's recommended composition for satisfying the Capability Catalogue's Content Control dimension (G1–G10) when the Client's sanctioned AI use does **not** require per-user-workstation filesystem agency, native desktop-application orchestration, or other Architecture B-specific capabilities (see §10).

**Defining property:** every submission to the LLM passes through a single architectural chokepoint — the Anonymisation Proxy — which performs reversible tokenisation, applies class-conditional policy, and produces a centralised audit record. Claude Desktop direct use is prohibited by Bypass Control.

### 1.2 When to choose Architecture A

Choose Architecture A when:

- The Client's Use Case Inventory does not include cases requiring per-user-workstation filesystem agency, native desktop-app orchestration, scheduled background tasks with strong audit evidence, or vendor-attested certification of the chat UI software itself.
- The Client values centralised audit, single chokepoint control, and provider-agnosticism over native Claude Desktop UX.
- The Client can enforce Bypass Control (Standing Order at Solo; MDM at Mid/Enterprise).

Choose Architecture B instead when any of the above conditions inverts. The Plan's Use Case Inventory drives the choice per use case; a Client may run both architectures in parallel for different sets of Use Cases.

### 1.3 Architecture diagrams — two reference variants

Architecture A has two reference variants that differ in **where the MCP host is deployed**. They share an identical role inventory, an identical detection stack, and an identical trust-boundary line; the only structural difference is whether MCP dispatch happens inside the Chat Frontend (Pattern 1) or adjacent to the Anonymisation Proxy (Pattern 2).

- **Pattern 1 — Frontend-hosted MCP** is the **default**. This is what FSP and most engagements should choose. It is buildable today with off-the-shelf components (LibreChat ships with an MCP host built in), aligns with the way the MCP specification expects clients to behave, and supports rich UX (the Frontend can render tool-call progress and prompt the operator before destructive tool calls).
- **Pattern 2 — Proxy-hosted MCP** is a **situational variant** for organisations that want zero-trust Frontends, unified audit at a single chokepoint, or are already running an MCP-aware proxy.

![Architecture A · Pattern 1 — Frontend-hosted MCP (default)](diagrams/architecture-a-pattern1.svg)

*Pattern 1 diagram: [`specs/diagrams/architecture-a-pattern1.svg`](diagrams/architecture-a-pattern1.svg).*

![Architecture A · Pattern 2 — Proxy-hosted MCP (situational variant)](diagrams/architecture-a-pattern2.svg)

*Pattern 2 diagram: [`specs/diagrams/architecture-a-pattern2.svg`](diagrams/architecture-a-pattern2.svg).*

Both diagrams use identical layout, palette, and colour conventions for direct visual comparability. All internal-firm wires carry real client data (rendered red); only the Anonymisation Proxy → LLM Provider wire crosses the firm trust boundary as anonymised tokens (rendered green). This is the single trust-zero guarantee both Patterns deliver — see §3.5.

---

## 2. Components (Roles)

Each component is a **role**, not a product. The Technology Fill section (§7) names current candidate products per role; the roles themselves are stable.

### 2.1 Chat Frontend

**Role (general).** The user-facing application through which the operator interacts with the LLM. Provides chat, file upload, conversation history, multi-user authentication (Pilot+), and audit-friendly logging. Configured to talk to the Anonymisation Proxy rather than the LLM provider directly — the Proxy is the operator's only sanctioned route to any LLM.

**Role under Pattern 1 (Frontend-hosted MCP — default).** The Frontend additionally **hosts the MCP client**. The MCP host capability is a sub-module of the Frontend application — same process, same trust unit. The Frontend dispatches MCP calls itself: it receives `tool_use` payloads from the LLM (which have already been token-reversed by the Proxy on the return leg), passes them to the MCP Gateway sub-module deployed inside the same Frontend, and relays anonymised `tool_result` payloads back via the Proxy to the LLM.

**Role under Pattern 2 (Proxy-hosted MCP — situational variant).** The Frontend is **MCP-transparent**. It does not host an MCP client. The Proxy intercepts `tool_use` server-side and dispatches via a server-side MCP Gateway. The Frontend handles only chat input/output and renders the reversed final response.

**Profile-specific requirements:**
- **Solo:** Single-user desktop client acceptable. Anthropic-protocol custom-endpoint support mandatory.
- **Pilot:** Multi-user with SSO/OIDC/LDAP. Per-entity access controls. Audit log accessible by Compliance.
- **Enterprise:** SCIM provisioning. RBAC roles + groups. Three-level audit verbosity (metadata / request / request+response). SIEM-friendly log output.

**Candidate frontends (canonical list).** This list was previously embedded in the architecture diagram; it now lives here so the diagram stays uncluttered.

Candidates (used in Architecture A):
- **LibreChat** — recommended for Pilot. Built-in MCP host satisfies the Pattern 1 deployment requirement directly; multi-user with OIDC/SAML/LDAP; sandboxed Docker Code Interpreter.
- **Cherry Studio** — recommended for Solo. Native Anthropic-protocol custom endpoint; MCP client built in; FileSystemServer with manual-approval gates.
- **Open WebUI** — Enterprise option. SCIM, RBAC, three-level audit verbosity, SIEM-friendly.
- **TypingMind Custom** — Enterprise option. SOC 2 Type II vendor-attested; self-hostable; commercial.

Anti-candidates (prevented by Bypass Control — no integration path that respects the Proxy chokepoint):
- **Claude Desktop Chat** — direct connection to Anthropic.
- **Claude Desktop Cowork** — direct connection to Anthropic.
- **claude.ai web** — direct connection to Anthropic.
- **ChatGPT, Microsoft Copilot, Google Gemini consumer tiers** — different provider relationships; consumer-tier training risk per the three-vector risk model (§3.5, Vector B).

Detailed evaluation — Solo / Pilot / Enterprise selection rationale and capability matrix against the Claude Desktop Cowork baseline — is captured in the project memory `project_architecture_a_frontend_landscape_2026_05`.

**Gateway capability contribution:** G1 paste (catches), G2 file upload (catches), G3 URL handling (catches; coordinates with Proxy for fetch), G6 L4 human checkpoint (renders), G7 reversal application (renders reversed output to user). Under Pattern 1 the Frontend additionally hosts the MCP Gateway sub-module (see §2.5).

### 2.2 Anonymisation Proxy

**Role.** The hot-path proxy through which every LLM request passes. Performs the detection stack (G6 L1–L3), applies reversible tokenisation, manages reversal map handling per class, and produces a per-request audit record.

**Profile-specific requirements:**
- **Solo:** Self-hosted on operator's machine or trusted infrastructure. L1 + L2 minimum; L3 optional.
- **Pilot:** Self-hosted or sanctioned cloud (residency-compliant). L1 + L2 + L3 for high-stakes classes. Centralised Vocabulary subscription.
- **Enterprise:** Self-hosted in VPC or sanctioned cloud. Full L1–L4 stack. SIEM integration mandatory. Reversal Escrow integration for high-stakes classes.

**Gateway capability contribution:** G1 paste interception (applies), G2 file content redaction (applies to text-extracted file content), G3 URL fetch+anonymise (applies if URL handler enabled), G6 detection layers L1/L2/L3 (runs), G7 reversal map maintenance (owns), G8 per-request audit (produces), G10 class-conditional behaviour (executes).

### 2.3 Vocabulary Service (Proxy-internal subsystem)

**Role.** Lives inside the Anonymisation Proxy. Authoritative source for detection patterns; maintains the Generic Vocabulary + Client-specific additions. Provides detection patterns to the Proxy's detection stack. Versioned. Maintained centrally; distributed within the Proxy. Not consumed by the MCP Gateway — the Gateway no longer runs a detection stack.

**Profile-specific requirements:**
- **Solo:** Local JSON config file maintained by the Owner. No distribution machinery.
- **Pilot:** Lightweight centralised vocabulary distributed to Proxy instances on update. Owner role at Client (typically Compliance Officer).
- **Enterprise:** Production-grade vocabulary management with telemetry ingestion (Proxy reports L1 misses caught by L2/L3), quarterly review cadence, audit-trail of pattern changes.

**Gateway capability contribution:** G9 Vocabulary management (owned by the Proxy, of which this is an internal subsystem).

### 2.4 Reversal Map Storage (Proxy-internal subsystem)

**Role.** Lives inside the Anonymisation Proxy. Holds the placeholder→original mappings for the current and (for high-stakes classes) past sessions. Encrypted at rest. Access-controlled. Class-conditional lifecycle: ephemeral for routine classes, escrowed for high-stakes. Used exclusively by the Proxy for its anonymise/reverse operations on both chat traffic and outbound MCP responses — the MCP Gateway does not read or write the Reversal Map.

**Access pattern.** Proxy reads + writes:
- Writes on first detection of an entity (chat input, file content, URL content, or returning MCP response).
- Reads on the return-leg from the LLM Provider (token → real) and on outbound anonymisation of MCP responses (real → existing token, for consistency).

**Profile-specific requirements:**
- **Solo:** OS-native secure storage (macOS Keychain / Windows Credential Manager). Ephemeral only.
- **Pilot:** OS-native local + escrow for high-stakes (centralised, encrypted, named-role access).
- **Enterprise:** Vault-grade escrow with deterministic tokenisation, role-based detokenisation, full retrieval audit.

**Gateway capability contribution:** G7 reversal map (storage layer, owned by the Proxy).

### 2.5 MCP Gateway (Agentic path only)

**Role.** MCP **allowlist enforcement, per-call audit, and request/response relay** between the caller (the Frontend in Pattern 1; the Proxy in Pattern 2) and the MCP Server Pool. The Gateway does **not** perform anonymisation, does **not** run the detection stack, and does **not** access the Reversal Map. All anonymisation work — including anonymisation of outbound MCP responses — is performed by the Anonymisation Proxy.

**Responsibilities:**
- Enforces the MCP allowlist — only Per-Profile-sanctioned MCP servers can be called.
- Audits every MCP call (server identity, call payload classification tags, success/failure).
- Relays the request to the targeted MCP server and the response back to the caller, unchanged.

**Deployment placement — the key Pattern 1 vs Pattern 2 difference (unchanged from v0.3):**
- **Pattern 1 (default):** The Gateway is a **sub-module of the Chat Frontend application** — same process, same trust unit, same deployment artefact. LibreChat ships with an MCP host capability that fulfils this role directly.
- **Pattern 2 (situational variant):** The Gateway is a **separate server-side component adjacent to the Anonymisation Proxy**, sharing the Proxy's trust unit rather than the Frontend's.

**Implementation implications.** Because the Gateway no longer needs a detection stack or Reversal Map access, off-the-shelf allowlist-enforcing reverse proxies with audit hooks become viable candidate implementations. The custom-engineered surface area for the Gateway is now minimal — the methodology no longer requires a bespoke anonymisation-capable MCP intermediary.

**Profile-specific requirements:**
- **Solo:** Optional; many Solo workflows do not use MCP. If used, the Frontend's built-in MCP host (Pattern 1) is the lightweight default.
- **Pilot:** Required if MCP is enabled. Per-call audit feeds the Aggregator. Pattern 1 is the default; Pattern 2 only if the firm has an existing MCP-aware proxy or has chosen unified-chokepoint audit as a hard requirement.
- **Enterprise:** Required if MCP is enabled. Integrated with the Identity Provider for per-user MCP authorisation. Pattern choice is a Plan-level decision driven by the firm's audit architecture.

**Gateway capability contribution:** G5 — MCP allowlist enforcement, per-call audit, request/response relay. (No longer "MCP response anonymisation" — that responsibility has moved to the Proxy in v0.4.)

### 2.6 MCP Server Pool

**Role.** The set of tools the agent may call. Filesystem, code interpreter (sandboxed), email/calendar/tracker connectors, browser automation, etc. Each MCP server is a separately-sanctioned tool with its own credentials and audit boundary.

**Important constraint.** The Filesystem MCP server operates on the *MCP server's* file environment (typically a shared Docker volume or mounted store), **not on the user's laptop filesystem**. This is the genuine difference between Architecture A's filesystem capability and Architecture B's. For shared-team file work this is fine; for per-user laptop file work, Architecture A does not equate to Cowork.

**Profile-specific requirements:**
- **Solo:** Minimal MCP allowlist; typically Code Interpreter only.
- **Pilot:** Curated allowlist defined in Phase 1.
- **Enterprise:** Allowlist governed by formal change-control; each MCP server treated as an ICT third-party (M-22).

**Gateway capability contribution:** G4 filesystem access (provides MCP-side filesystem capability; **not equivalent to user-laptop filesystem**), G5 MCP capability provision. All responses are relayed by the MCP Gateway and anonymised by the Anonymisation Proxy on the outbound leg (not by the Gateway — see §2.5).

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

Architecture A's MCP flow differs between the two Patterns in **where the token-reversal step happens** and **where the MCP Gateway sits in the dispatch chain**. Both Patterns deliver the same trust-zero guarantee at the firm boundary: the LLM Provider never sees real client data.

A concrete worked example — *"List my meetings this month with Siemens"* — runs through both Patterns below. The Calendar MCP server inside the firm operates on real data because it must; the architecture protects against the *LLM provider* (outside the firm's trust boundary) ever seeing real entity values.

#### 3.4.1 Pattern 1 — Frontend-hosted MCP (default)

1. Operator types in Chat Frontend: *"List my meetings this month with Siemens"*.
2. Frontend → Anonymisation Proxy. Real values, traffic stays inside the firm trust boundary.
3. Proxy tokenises: `Siemens → [ORG_1]`; writes to Reversal Map; sends anonymised request to LLM Provider API. **This is the only wire crossing the firm boundary, and it carries only anonymised tokens.**
4. LLM emits a `tool_use` targeting the Calendar MCP: `calendar.search({query: "meetings with [ORG_1]"})`. Response returns to the Proxy (still anonymised).
5. Proxy **reverses tokens** in the `tool_use` on its return leg (its default behaviour) and ships the now-real-valued payload to the Frontend.
6. Frontend's MCP host sub-module dispatches the `tool_use` to the **Frontend-hosted MCP Gateway** (intra-Frontend; real values throughout).
7. Gateway enforces the allowlist, audits the call, and relays the real-valued query to the Calendar MCP server inside the firm; receives a real-valued result (meeting metadata with real attendee names).
8. Gateway ships the **real-valued `tool_result` back to the Frontend** unchanged (no anonymisation by the Gateway in v0.4).
9. Frontend forwards the real-valued `tool_result` to the Proxy.
10. **Proxy runs the detection stack on the `tool_result`** and anonymises real entities → tokens, writing any new entities first surfaced by the MCP response (e.g., `[PERSON_2] = Sarah Johnson`) to the Reversal Map for consistent token assignment.
11. Proxy → LLM Provider API (anonymised `tool_result`).
12. LLM emits its final natural-language response (containing tokens) → Proxy reverses tokens on the return leg → Frontend renders the fully-reversed response to the operator.

Audit events are emitted at each step. The Frontend's audit reflects the intra-Frontend Gateway dispatch; the Gateway's audit reflects the per-call MCP allowlist+relay; the Proxy's audit reflects every boundary-crossing request/response *and* the detection-stack outcomes on outbound MCP results.

#### 3.4.2 Pattern 2 — Proxy-hosted MCP (situational variant)

1. Operator types in Chat Frontend: *"List my meetings this month with Siemens"* (same operator input as Pattern 1).
2. Frontend → Anonymisation Proxy. Real values.
3. Proxy tokenises → LLM Provider API (anonymised).
4. LLM emits `tool_use` containing `[ORG_1]` → Proxy.
5. Proxy **intercepts the `tool_use` server-side** (an MCP-aware capability — not present in Grepture v1; see §10 watchlist), reverses tokens to real values.
6. Proxy dispatches the real-valued `tool_use` to the **server-side MCP Gateway**.
7. Gateway enforces the allowlist, audits the call, relays to the Calendar MCP server, and relays the **real-valued `tool_result` back to the Proxy** unchanged (no anonymisation by the Gateway in v0.4).
8. **Proxy runs the detection stack on the `tool_result`** and anonymises real entities → tokens, writing any new entities (e.g., `[PERSON_2] = Sarah Johnson`) to the Reversal Map.
9. Proxy forwards the anonymised `tool_result` to the LLM Provider.
10. LLM's final natural-language response → Proxy reverses tokens → Frontend renders the reversed response to the operator. The Frontend is MCP-transparent throughout; it never sees the `tool_use` / `tool_result` exchange.

Audit lands at a single chokepoint (the Proxy) for both the chat request/response and the outbound-side detection on MCP results; the Gateway contributes per-call allowlist+relay audit alongside. This is the structural benefit Pattern 2 exists to deliver.

#### 3.4.3 When to choose which Pattern

**Pattern 1 is the default.** Choose Pattern 2 only when one of the following applies:

- **Multi-frontend organisations want zero-trust Frontends** — the Frontend can be swapped, upgraded, or compromised without affecting the MCP security posture, because no MCP-relevant state or credentials live in the Frontend.
- **Unified audit at a single chokepoint** (the Proxy) is a regulator or compliance requirement.
- **MCP-aware proxy capability is already in place** in the firm's environment, making Pattern 2 the lower-effort fit.

For the FSP first engagement and most Boot Camp deployments, **Pattern 1 is the appropriate choice**: it is buildable today off the shelf (LibreChat ships with an MCP host), aligns with the way the MCP specification expects clients to behave, and supports rich UX — the Frontend can render tool-call progress, prompt the operator before destructive tools, and surface MCP errors in-stream.

#### 3.4.4 Worked example — content at each step (Pattern 1)

Concrete illustration of Pattern 1, with content shown at each hop. A CCO or CTO's first sharp question is typically *"if you anonymise the query, how does the tool actually find anything?"* — this table is the answer and should anchor a dedicated deck callout slide (see project memory `project_deck_callouts`).

| # | Step | Content at this point |
|---|---|---|
| 1 | Operator types in Chat Frontend | `"List all my meetings this month with Siemens"` |
| 2 | Frontend → Proxy (inside firm boundary) | Same text |
| 3 | Proxy tokenises: `[ORG_1] = Siemens`; writes to Reversal Map | `"List all my meetings this month with [ORG_1]"` |
| 4 | Proxy → LLM Provider API (**crosses firm boundary; anonymised**) | Anonymised request |
| 5 | LLM emits `tool_use` for Calendar MCP; returns to Proxy | `calendar.search({query: "meetings with [ORG_1]"})` |
| 6 | Proxy **reverses tokens** on return leg → Frontend | `calendar.search({query: "meetings with Siemens"})` |
| 7 | Frontend's MCP host dispatches to Frontend-hosted MCP Gateway | Real-valued call (intra-Frontend) |
| 8 | Gateway enforces allowlist, audits the call, relays → Calendar MCP server inside firm | Real query with real entity name |
| 9 | Calendar MCP returns real meeting data | `[{title: "Q3 Strategy with Siemens", attendees: ["Sarah Johnson", "Carl M", "John Smith"], …}]` |
| 10 | Gateway relays the real-valued `tool_result` back to the Frontend (no anonymisation by Gateway in v0.4) | Real meeting data, unchanged |
| 11 | Frontend → Proxy (real-valued `tool_result`, still inside firm boundary) | Real meeting data, unchanged |
| 12 | **Proxy runs detection stack and anonymises**; new entities written to Reversal Map: `[PERSON_2] = Sarah Johnson`, `[PERSON_3] = John Smith` | `[{title: "Q3 Strategy with [ORG_1]", attendees: ["[PERSON_2]", "Carl M", "[PERSON_3]"], …}]` |
| 13 | Proxy → LLM Provider (**crosses firm boundary; anonymised**) | Anonymised `tool_result` |
| 14 | LLM produces summary using only tokens; returns to Proxy | `"You have 3 meetings with [ORG_1] this month: Q3 Strategy on May 22 with [PERSON_2] and [PERSON_3], …"` |
| 15 | Proxy reverses tokens on return leg; Frontend renders to operator | `"You have 3 meetings with Siemens this month: Q3 Strategy on May 22 with Sarah Johnson and John Smith, …"` |

**Trust-boundary implication.** Only steps 4 and 13 cross the firm boundary — and both carry only anonymised tokens. Every wire on which real client data flows stays inside the firm trust unit. The Calendar MCP must operate on real data (that is its job); the firm's existing trust posture for the calendar system applies; the MCP server inherits it. The anonymisation step on the MCP response now happens at the **Proxy** (step 12), not at the Gateway — the trust-boundary explanation is unchanged; only the implementation locus of the anonymisation step has moved.

### 3.5 Why this architecture exists — the three-vector risk model

The architecture's choices are load-bearing because they collapse three structurally distinct risks into one auditable control. Each vector has a different mechanism, a different mitigation, and matters differently to a regulated FS buyer. Stating them explicitly is what lets the methodology defend specific design choices when challenged.

**Vector A — Storage + breach.** The LLM provider stores requests (Anthropic API default: 30-day input/output retention; longer for safety review). The provider then gets breached, compelled (subpoena, government order), or experiences insider exfiltration — historical data leaks. Real risk despite Anthropic's strong security posture (SOC 2 Type 2, ISO 27001); recent peer-SaaS breaches (Snowflake, Okta, LastPass) prove vendor risk is non-zero.

**Vector B — Training contamination + cross-client leak.** The LLM provider trains on customer data, the model memorises content, the memorised content surfaces in another customer's response. The Anthropic API tier contractually does NOT train on customer data — this vector is largely blocked by policy *today* on the API tier. But the consumer tier (claude.ai free, ChatGPT free) DOES train by default — Samsung-leaks-source-code-via-ChatGPT (2023) was the canonical incident. Bypass Control (see §6) addresses the consumer-tier shadow-IT exposure surface. Future-proofing matters because policy can change.

**Vector C — Compliance / contractual (dominant for FS).** Independent of any technical breach, a regulated FS firm has hard obligations prohibiting client data crossing the firm boundary without controls:
- **MNPI** (securities law) — material non-public information cannot be disclosed outside need-to-know, including to third-party processors.
- **Contractual NDAs with clients** — often explicitly forbid disclosure to ANY third-party subprocessor without written consent.
- **GDPR and data-protection regimes** — client personal data needs lawful basis for third-party processing.
- **Regulator expectations** (FINMA, FCA, SEC, MAS) — demonstrate the control, not just trust the vendor.

This vector materialises with zero technical breaches. It is what gets the firm fined, sued, or subject to regulatory action.

**Dominance order for the FS context (load-bearing for the methodology):**

1. **Vector C dominates** — controls must be auditable; "trust the vendor" is not a defensible regulatory posture.
2. **Vector A second-order** — real but lower probability; high consequence when realised.
3. **Vector B mostly mitigated** by API-tier no-training policy; the remaining surface is consumer-tier shadow IT, which is addressed by Bypass Control (§6).

**How Architecture A collapses all three.** Because the LLM Provider never receives real client data:
- **Vector A:** if the provider is breached, there is nothing of the firm's to leak.
- **Vector B:** the provider trains on tokens, not real values — no useful memorisation possible.
- **Vector C:** the firm can demonstrate to regulators that client data did not cross the boundary; the centralised audit log proves it.

This is a **trust-zero posture**: the firm does not rely on Anthropic's (or any vendor's) promises about no-training, encryption-at-rest, or no-breach. The firm controls the boundary itself, and the control is auditable.

**Pitch framing for the FS buyer:**

> "We do not have to trust Anthropic — and neither do you. The data they receive cannot be re-identified, so even worst-case vendor failure does not expose your clients."

This is the keystone framing for the FS-buyer conversation and warrants a dedicated deck slide (see project memory `project_deck_callouts`).

---

## 4. Gateway Capability Coverage Matrix

Cross-reference of the Gateway Specification's G1–G10 capabilities against Architecture A's components. The cell content states *which component(s) realise the capability* in Architecture A.

| Capability | Realised by | Architecture A coverage |
|---|---|---|
| **G1 Text paste interception** | Chat Frontend + Anonymisation Proxy | ✓ Strong — paste flows through Frontend → Proxy → LLM |
| **G2 File upload interception** | Chat Frontend (text extraction) + Anonymisation Proxy | ◐ Depends on Frontend's text-extraction behaviour; some Frontends send binaries directly. **Verify per Technology Fill candidate.** |
| **G3 URL fetch+anonymise** | Chat Frontend (handler) or Anonymisation Proxy (URL detection + fetch) | ✗ No off-the-shelf product as of 2026-05-18. Operator-discipline backstop. |
| **G4 Agentic filesystem read** | MCP Server Pool (Filesystem MCP) | ◐ **MCP-side filesystem, not user-laptop filesystem**. Not equivalent to Architecture B's coverage. |
| **G5 MCP allowlist, audit, relay + outbound anonymisation** | MCP Gateway (allowlist enforcement, per-call audit, request/response relay; see §2.5) + Anonymisation Proxy (outbound MCP-response anonymisation, in addition to chat-direction anonymisation) | ✓ When MCP Gateway deployed; ◐ Solo without MCP Gateway. Off-the-shelf allowlist-enforcing reverse proxies with audit hooks are now viable Gateway implementations (v0.4 simplification). |
| **G6 Multi-layer detection** | Anonymisation Proxy (L1–L4); covers both chat traffic and outbound MCP responses | ✓ L1 + L2 always; L3 class-gated; L4 at Frontend |
| **G7 Reversal map** | Anonymisation Proxy + Reversal Map Storage (Proxy-internal subsystem, §2.4) | ✓ Strong — Architecture A's natural strength; class-conditional handling clean; Gateway no longer touches the Map (v0.4) |
| **G8 Audit log** | Audit Aggregator (collects from all components) | ✓ Strong — single chokepoint produces clean centralised audit |
| **G9 Vocabulary management** | Vocabulary Service (Proxy-internal subsystem, §2.3) | ✓ Profile-scaled; used only by the Proxy (v0.4) |
| **G10 Class-conditional behaviour** | Anonymisation Proxy (policy execution) | ✓ Policy applied at the Proxy chokepoint |

**Net assessment.** Architecture A satisfies the Gateway Specification fully for G1, G6, G7, G8, G9, G10. Partially for G2 (Frontend-dependent), G5 (Solo can omit MCP Gateway; with Gateway deployed, the relay+audit posture and the Proxy's outbound anonymisation jointly satisfy G5). Weak for G3 (market gap), G4 (different from user-laptop semantics, not necessarily a defect — depends on Use Case).

---

## 5. Profile-Specific Guidance

### 5.1 Solo Profile

- **Chat Frontend:** Single-user desktop client with custom-endpoint support.
- **Anonymisation Proxy:** Self-hosted on operator's machine; L1 + L2 (regex + NER); L3 deferred at v1.
- **MCP Gateway:** Typically omitted unless operator uses agentic features.
- **MCP Server Pool:** If any, code interpreter only; no filesystem MCP at Solo.
- **Audit Aggregator:** Local SQLite, producible on demand.
- **Identity Provider:** N/A.
- **Bypass Control:** Owner's Standing Order.
- **Honest constraint:** G3 URL handling, G5 MCP, and SIEM integration are minimal or absent. Documented as Plan-level acknowledgments.

### 5.2 Pilot Profile

- **Chat Frontend:** Multi-user with SSO/OIDC. Per-entity access controls.
- **Anonymisation Proxy:** Self-hosted in trusted infrastructure or sanctioned cloud (EU residency for UK/EU clients). Full L1–L3.
- **Vocabulary Service:** Centralised lightweight service.
- **Reversal Map Storage:** Local for routine + escrow for high-stakes within pilot population.
- **MCP Gateway:** Required if MCP enabled.
- **Audit Aggregator:** Light SIEM (Datadog / Elastic).
- **Identity Provider:** Existing Client IdP via OIDC/SAML.
- **Bypass Control:** IT does not deploy Claude Desktop to pilot population's managed devices; AUP enforces.
- **Pilot duration and graduation triggers defined in the Plan.**

### 5.3 Enterprise Profile

- **Chat Frontend:** Multi-user with SCIM provisioning, RBAC roles + groups, audit verbosity options. Vendor-attested SOC 2 / ISO 27001 preferred where available.
- **Anonymisation Proxy:** Self-hosted in firm VPC. Full L1–L4. SIEM integration mandatory.
- **Vocabulary Service:** Production-grade with telemetry ingestion and quarterly review.
- **Reversal Map Storage:** Vault-grade for escrow; OS-native local for routine.
- **MCP Gateway:** Required. Per-user MCP authorisation via IdP.
- **Audit Aggregator:** Full integration with firm's existing SIEM (Splunk / Sentinel / Purview).
- **Identity Provider:** Existing Client IdP with SCIM and conditional access.
- **Bypass Control:** MDM enforcement — Claude Desktop installation blocked on managed devices; `claude.ai` web access controlled at network layer.

---

## 6. Bypass Control — load-bearing

Without Bypass Control, Architecture A is a paper control. This section is non-negotiable.

The architecture's centralisation of policy at the Anonymisation Proxy creates a single chokepoint that is also a single bypass target. If an operator can simply open Claude Desktop and paste sensitive content directly to Anthropic, the entire architecture's audit, anonymisation, and class-conditional behaviour are silently defeated.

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
| **Grepture** (OSS or EU cloud) | ★ recommended | ★ recommended | acceptable | Reversible tokenisation as headline feature. Free tier 1k/mo cloud; self-hostable. **Verify file-upload handling and pricing for higher tiers.** |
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
| **Solo (Boot Camp Essentials default)** | Cherry Studio (or Jan) + Grepture self-hosted + Anthropic Team tier + local SQLite audit |
| **Pilot** | LibreChat (Docker) + Grepture self-hosted + Obot MCP Gateway + Anthropic Team/Enterprise + Datadog/Elastic SIEM + Client IdP via OIDC |
| **Enterprise (Boot Camp Bespoke default)** | Open WebUI (or TypingMind Custom for cert) + Grepture self-hosted (or LiteLLM+Presidio) + Obot MCP Gateway + Anthropic Enterprise + Splunk/Sentinel + Client IdP with SCIM |

### 7.5 Out of scope for Technology Fill

This document does not pick winners between commercial vs OSS, EU vs US hosting, or specific feature variants. Those are Plan-level decisions driven by the Client's existing stack, compliance posture, and budget. The Vendor Selection Specification artifact (Plan Pack) carries the per-Client scoring.

---

## 8. Failure Modes

| Failure | Architecture A response |
|---|---|
| Anonymisation Proxy unreachable | Chat Frontend blocks submission (fail-closed); operator alerted; incident logged. |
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
| **LLM provider introduces native token-handling in tool-call routing** (e.g., Anthropic feature where tool calls would never carry raw tokens out and the provider handles the translation server-side) | Speculative | Would simplify Architecture A: the agent-loop token-translation dance collapses, and the Reversal-Map round-trip across the firm boundary is no longer needed. Likely accelerates Architecture A adoption further. |
| **MCP-aware proxies mature** (signal for re-evaluating Pattern 2 viability) | Watch | Pattern 2 requires the Anonymisation Proxy to parse LLM-provider response payloads, identify `tool_use` blocks, reverse tokens, dispatch to the MCP Gateway server-side, and (under v0.4) run the detection stack and anonymise the returning `tool_result` before forwarding to the LLM. As of 2026-05, **Grepture v1 does not have this capability**; Anthropic's MCP Connectors (server-side MCP integration in the Messages API) is a closely related but not identical pattern. Track: (a) Grepture roadmap for MCP-aware extensions; (b) availability of off-the-shelf MCP-aware proxies; (c) Anthropic MCP Connectors evolution. Re-evaluate Pattern 2 default-vs-situational positioning quarterly. The v0.4 Gateway simplification does not change Pattern 2's dependence on MCP-aware Proxy capability — if anything it concentrates that dependency, since the Proxy now also owns outbound MCP-response anonymisation. |

When any of these signals fires, the Technology Fill section is updated, the reference composition recommendations may shift, and the Plan Pack's Vendor Selection Specification template is revised. The architecture itself does not change.

---

## 11. Versioning

- **Document version:** v0.4 (Draft, 2026-05-19)
- **Technology Fill snapshot date:** 2026-05-18
- **Next scheduled Technology Fill refresh:** 2026-08-18 (quarterly cadence per methodology operations)
- **Architecture revision:** triggered only by Capability Watchlist signals that materially change the architecture's component roles; not by Technology Fill changes.

## Change log

- **v0.4 (2026-05-19)** — Architectural decision: **MCP Gateway further simplified to "allowlist + audit + relay" only** — no anonymisation responsibility. Outbound MCP-response anonymisation moves from the Gateway to the **Anonymisation Proxy**, which now runs the detection stack over returning `tool_result` payloads in addition to chat traffic. **Vocabulary Service (§2.3) and Reversal Map Storage (§2.4) reframed as Proxy-internal subsystems** rather than external Supporting Services; the Gateway no longer reads or writes the Reversal Map. **Supporting Services block reduced to Identity Provider + Audit Aggregator only.** Per-service dashed-line specificity introduced in Pattern diagrams (auth vs audit events; updated in parallel by the diagrams subagent). **Off-the-shelf Gateway candidates (existing allowlist-enforcing reverse proxies with audit hooks) now viable** — Gateway custom surface area minimised. Pattern 1 / Pattern 2 framing, three-vector risk model, candidate-frontend list, and trust-boundary guarantee all preserved unchanged. Capability matrix G5 row, §3.4.1 and §3.4.2 flows, and §3.4.4 worked-example table updated accordingly. The §10 MCP-aware proxies watchlist entry now notes that the Proxy under Pattern 2 additionally owns outbound MCP-response anonymisation under v0.4.
- **v0.3 (2026-05-19)** *(superseded by v0.4 simplification — Gateway anonymisation responsibility removed; Vocabulary and Reversal Map reframed as Proxy-internal. Entry text preserved for audit trail of methodology evolution.)* — Pattern 1 / Pattern 2 split formalised, with **Pattern 1 (Frontend-hosted MCP) as the default** and Pattern 2 (Proxy-hosted MCP) as a situational variant. Simplified the **MCP Gateway** to an **output-side anonymisation membrane**; dropped the bi-directional translation framing (token reversal now happens at the Proxy, not the Gateway). Added new **§3.5 three-vector risk model** anchoring why the architecture exists (Vector A storage+breach, Vector B training contamination, Vector C compliance/contractual — dominance order C > A > B for FS) and the trust-zero pitch framing. Absorbed the canonical **candidate-frontend list** into §2.1 from the diagrams. Replaced the single `architecture-a.svg` reference with two Pattern diagrams (`architecture-a-pattern1.svg`, `architecture-a-pattern2.svg`). Added new §10 watchlist entry tracking **MCP-aware proxy maturity** as the signal for re-evaluating Pattern 2 positioning. Removed legacy "v1 reality / v2 aspiration" language throughout.
- **v0.2 (2026-05-18)** — Elaborated §3.4 MCP / agentic flow with bi-directional translation semantics and added a worked example (Siemens calendar query). Updated diagram to show MCP Gateway's bi-directional role, LLM ↔ MCP agent loop, and Reversal Map ↔ MCP Gateway connector. Added Capability Watchlist signal for native LLM-provider token handling. *(Superseded by v0.3 — the bi-directional Gateway framing was simplified and the single diagram was replaced by two Pattern variants.)*
- **v0.1 (2026-05-18)** — Initial draft. Component roles, data flows, Profile-specific guidance, Technology Fill snapshot based on May 2026 vendor research, Capability Watchlist signals.
