# Capability Catalogue

*Multi-dimensional capability framework for evaluating AI tools, components, and architectures in regulated-firm contexts.*

**Version:** v0.3 (Draft, 2026-05-19)
**Status:** Methodology IP. Vendor-neutral. Specifies capability requirements and rates candidates with neutral wording; does not recommend specific commercial products as a sale.
**Owner:** AI Audit Boot Camp methodology
**Predecessor:** *Content Gateway Specification* v0.2 (2026-05-18) — superseded; scope expanded from a single dimension (content control) to five dimensions and reframed as the Catalogue. See §9 change log.

---

## 1. Introduction

### 1.1 Purpose

The Capability Catalogue is the methodology's multi-dimensional reference for evaluating AI tools, components, and architectures intended for use inside regulated firms. It is the rubric that sits behind every product-level conversation in the Plan: which capabilities matter, how each candidate rates against them, where the trade-offs lie.

The Catalogue replaces and expands the predecessor *Content Gateway Specification* (v0.2). That document specified one dimension — content control — across the ten capabilities G1–G10. The Catalogue preserves G1–G10 as one of five dimensions, realigned to Architecture A v0.4, and adds four more: functional capability, operational capability, compliance capability, and trust posture. The five-dimension framing is what most regulated-firm buyers actually need when deciding which chat frontend, which proxy, or which composition to adopt; a one-dimension framing flatters the analysis but understates the decision.

### 1.2 Two uses

The Catalogue supports two distinct uses:

1. **Capability requirements when designing an architecture.** Each dimension lists capabilities a candidate architecture must address. The five dimensions together describe a complete capability surface for an AI tool serving a regulated-firm operator. A Reference Architecture (currently Architecture A; Architecture B forthcoming) is in part defined by which capabilities it covers natively, which it covers via composition, and which it deliberately leaves to operator-discipline backstop.
2. **Component evaluation when selecting tools to deploy.** The Catalogue's matrix (§7) rates candidate products against capabilities. The matrix is the consultant's evaluation tool — used to support the Client's own procurement decision, never to substitute for it. Cells are deliberately small (✓ / ◐ / ✗ / ? / N/A) so the matrix scales as the candidate set grows.

### 1.3 Trade-offs are the explicit point

A tool may rate highly on one dimension and poorly on another. A self-hosted open-source frontend tends to score well on Content Control and Trust posture but lag on Functional breadth. A consumer-tier vendor frontend tends to invert that pattern. The Catalogue is structured to make these trade-offs visible rather than hide them inside a single composite score. §8 names the common trade-off patterns and discusses how to weight dimensions for different engagement types and Firm-Size Profiles.

### 1.4 Audience

- **AI Audit Boot Camp consultants** — use the Catalogue as the standing rubric across engagements; freeze a version into each Plan's Engagement Snapshot.
- **Client CTOs, CCOs, and compliance teams** — use the Catalogue to interrogate the consultant's recommendations and to run their own vendor-evaluation working groups after engagement close.
- **Vendor-evaluation working groups** — use the Catalogue's matrix as a starting structure; extend with Client-specific weightings.

### 1.5 How the Catalogue is maintained

- Versioned independently of any Engagement; the Plan's Engagement Snapshot freezes a version.
- Annual Specification Refresh aligned with the Product Landscape Refresh; out-of-cycle revisions triggered by material market change or by new In-Scope AI Tools entering the methodology.
- Maintained alongside the Reference Architectures. Architecture A is the current reference companion; Architecture B is forthcoming. The Catalogue's capability statements are architecture-agnostic so they apply to both.

### 1.6 Posture reminders

- **Independent Advisor Posture.** The Catalogue describes capability requirements and rates candidates with neutral wording. It does not market products. Where ratings favour a particular candidate at a particular Profile, that judgement is the consultant's professional opinion, surfaced for the Client's scrutiny — never a sales recommendation. Any vendor entry in the matrix should read as "this candidate appears to satisfy capability X" rather than "buy this".
- **Accountability Preservation Principle.** The Catalogue equips the Client's procurement and compliance functions to make informed component decisions. It does not substitute for the Client's own evaluation, security review, or third-party assurance work. The Client retains every accountability the Catalogue exists to support.

---

## 2. Content Control capabilities (G1–G10)

This is the dimension previously specified as the full *Content Gateway Specification* (v0.2). The G-numbered capabilities are preserved and realigned to **Reference Architecture A v0.4**, in which the Anonymisation Proxy owns the detection stack and Reversal Map (including over outbound MCP responses), and the MCP Gateway is simplified to allowlist enforcement, per-call audit, and request/response relay.

Each capability is stated as a property the **architecture as a whole** must present — not as a property of any one component. Architecture A's component-level realisation of these capabilities is documented in `reference-architecture-a.md` §4.

### G1 — Text paste / clipboard interception

**Functional**
- F1.1 Intercept clipboard-paste and direct-input events directed at the In-Scope AI Tool's input surface.
- F1.2 Apply the detection stack (G6) before content reaches the LLM.
- F1.3 Substitute detected entities with reversible placeholders.
- F1.4 Present a user confirmation checkpoint (G6 L4) before submission for any class above DS-01 Public.
- F1.5 Maintain a reversal map for the session (G7).

**Non-functional**
- NF1.1 Latency: < 2 seconds for content up to 50KB.
- NF1.2 Detection runs offline (no cloud dependency on the hot path) at Solo Profile.
- NF1.3 Available across macOS and Windows.

**Test**
- T1.1 Synthetic document with 10 known entities → all substituted in submitted content → reversal restores all.

### G2 — File upload interception

**Functional**
- F2.1 Intercept file-upload events to the AI Tool: drag-drop, attach button, and any equivalent surface.
- F2.2 Support formats: PDF, DOCX, XLSX, PPTX, plain text, common image formats (PNG, JPEG, TIFF), HTML.
- F2.3 Produce an anonymised copy of the file in the same format (or a documented mapped format) preserving structure where feasible.
- F2.4 Maintain file-to-reversal-map binding for the session.
- F2.5 OCR support for image content and embedded images within PDFs.

**Non-functional**
- NF2.1 File size: up to 10MB at Solo Profile; up to 100MB at Pilot/Enterprise.
- NF2.2 Latency: linear in file size; < 30 seconds for a 10MB file at Solo.

**Test**
- T2.1 PDF with mixed text and embedded images containing identifiable content → all entities detected and anonymised in the output file → reversal restores correctly.

### G3 — URL paste interception (fetch + anonymise)

**Functional**
- F3.1 When a URL appears in content destined for the AI Tool, the architecture must either (a) detect the URL, fetch the content locally, anonymise it, and substitute the URL with the anonymised content; or (b) prompt the operator to perform the fetch+anonymise locally before submission.
- F3.2 User confirmation required for any URL fetch.
- F3.3 Allowlist/denylist of fetchable domains per Profile.

**Non-functional**
- NF3.1 Where (a) is technically infeasible (e.g., at Solo Profile without a custom fetcher), the operator-discipline backstop applies: AUP requires the operator to fetch+anonymise locally before any URL is exposed to the AI Tool.

**Test**
- T3.1 Paste content containing a URL → architecture either anonymises the URL content inline or blocks the paste with a prompt to fetch locally.

**Market gap acknowledgement (2026-05-19).** No off-the-shelf product implements G3 today. This capability is operator-discipline at all Profiles in v1.

### G4 — Agentic filesystem-read interception

**Functional**
- F4.1 Restrict any agent's filesystem access to a designated Working Corpus directory per matter/engagement.
- F4.2 Pre-process the Working Corpus before the agent operates on it (apply the detection stack to all files), producing an anonymised corpus.
- F4.3 Maintain a per-corpus reversal map for the agent session.
- F4.4 Alternative implementation: a read-time filesystem shim that applies the detection stack on each file read by the agent.
- F4.5 Capability-minimisation: screen-capture, clipboard-read, and arbitrary-application-read capabilities (where the agent exposes them) are off by default and may be opted in only per matter with explicit justification logged.

**Non-functional**
- NF4.1 Working Corpus boundary enforced by OS file-access controls where the operating environment supports them (macOS sandbox profiles, Windows ACLs).
- NF4.2 Where technical enforcement is infeasible, AUP + Owner's Standing Order codify the operator-discipline backstop.

**Test**
- T4.1 Agent session configured with a Working Corpus containing both anonymised and non-anonymised files → agent's accessible content includes only anonymised data.

**Architecture-A note.** Architecture A satisfies G4 via the MCP Server Pool's Filesystem MCP, which operates on a shared MCP-side filesystem rather than the operator's laptop. For per-user laptop file work, this is not equivalent to Architecture B's coverage. The capability statement itself is architecture-agnostic; how it is realised is an architecture-level decision.

**Market gap acknowledgement (2026-05-19).** No off-the-shelf product enforces F4.1 as a first-class policy concept for Claude Desktop Cowork. Closest reference is `noirdoc` (open source; Claude Code, not Desktop). For Architecture B contexts, this capability is operator-discipline + OS access control at all Profiles in v1.

### G5 — MCP allowlist enforcement, per-call audit, request/response relay

*Realigned to Architecture A v0.4. The previous v0.2 definition framed G5 as "bi-directional translation" performed inside the MCP Gateway. In v0.4 that responsibility has split: the **MCP Gateway** enforces the allowlist, audits per call, and relays the request and response between caller and MCP server pool; the **Anonymisation Proxy** owns all anonymisation work — including anonymisation of outbound MCP responses — because the Proxy already owns the detection stack and the Reversal Map.*

**Functional**
- F5.1 **MCP allowlist enforcement.** Only sanctioned MCP servers can be invoked; unallowed servers cannot be configured for use. Allowlist scoped per Profile.
- F5.2 **Per-call audit.** Log every MCP tool call with: server identity, call payload classification tags (without recording the entity values themselves), success/failure, latency, caller identity.
- F5.3 **Request/response relay.** Relay the request to the targeted MCP server and the response back to the caller without modification. The Gateway does **not** perform anonymisation, does **not** run the detection stack, and does **not** access the Reversal Map.
- F5.4 **Anonymisation of MCP responses is owned by the Anonymisation Proxy.** Outbound `tool_result` payloads pass through the Proxy, which applies the full detection stack (L1–L4) and substitutes detected entities with placeholders before the response enters the LLM provider's model context. New entities first surfaced by MCP responses (e.g., a real attendee name returned by a Calendar MCP) are written to the Reversal Map for consistent token assignment.
- F5.5 **Token reversal on the LLM → MCP leg is also performed by the Proxy.** Tool-call payloads emitted by the LLM are reversed at the Proxy before being relayed to the MCP Gateway, so the MCP server receives real values and can match against real data inside the firm.
- F5.6 **Trust-boundary statement.** The MCP server itself operates on real data and is *inside* the firm's trust boundary. The LLM provider is *outside*. The Proxy is the translation membrane between them; the MCP Gateway is the controlled-relay membrane between the caller and the sanctioned MCP server set.
- F5.7 **MCP server treatment.** Each allowlisted MCP server is treated as an ICT third-party (M-22) and credential-scoped.

**Non-functional**
- NF5.1 Detection-stack parity is automatic in v0.4 because both chat traffic and outbound MCP responses pass through the same Proxy instance. A divergence between the two paths is not architecturally possible.
- NF5.2 Off-the-shelf allowlist-enforcing reverse proxies with audit hooks are viable Gateway candidates under v0.4 — the Gateway no longer requires bespoke anonymisation logic.

**Test**
- T5.1 (outbound anonymisation) Configure an MCP server returning content with embedded PII → architecture anonymises before the model consumes the response. *(Realised at the Proxy under Architecture A v0.4.)*
- T5.2 (inbound reversal) Submit a user query that anonymises "Siemens" → "[ORG_1]"; verify the LLM's subsequent tool call payload reaches the MCP server with "Siemens" restored. *(Realised at the Proxy under Architecture A v0.4.)*
- T5.3 (parity) Submit identical sensitive content via paste vs. via MCP response; verify identical token substitutions for the same input. *(Trivially satisfied under v0.4 because both paths share the Proxy.)*
- T5.4 (allowlist) Attempt to invoke an unallowed MCP server → blocked at the Gateway; audit event logged.

**Market gap acknowledgement (2026-05-19).** Allowlist-enforcing MCP reverse proxies are increasingly available off the shelf; Obot MCP Gateway (OSS) remains the canonical reference but is no longer the only credible implementation now that the Gateway's responsibility has narrowed.

### G6 — Multi-layer detection

**Functional**
- F6.1 (L1) **Regex + curated lookup tables.** Deterministic patterns: account numbers, NI/SSN, matter codes, deal codenames, identifiable formats; per-Client Vocabulary entries.
- F6.2 (L2) **Named Entity Recognition.** Statistical/ML extraction: person names, addresses, organisations, dates, locations.
- F6.3 (L3, optional) **LLM-as-detector for oblique references.** Activated only for high-stakes classes; runs on a model isolated from the primary AI Tool submission channel.
- F6.4 (L4) **Human review checkpoint.** User-facing confirmation before submission for any class above DS-01 Public. Rendered at the Chat Frontend; underlying detection happens at the Anonymisation Proxy.
- F6.5 All layers log their detections separately (counts and types, not values) for audit and Vocabulary tuning.

**Non-functional**
- NF6.1 L1 and L2 run locally (offline) at all Profiles.
- NF6.2 L3 must run locally or on a sanctioned isolated endpoint. It must never run on the primary AI Tool submission channel (same-model blindness risk).
- NF6.3 False-negative rate target: < 1% for Vocabulary-known patterns at L1. Statistical target for L2 stated per chosen engine.
- NF6.4 Cross-model audit (L3 on a different model family than the primary tool) is recommended for high-stakes classes once multiple In-Scope Tools exist; deferred at v1 (Claude is the only In-Scope vendor).
- NF6.5 The detection stack operates over **both chat-direction traffic and outbound MCP `tool_result` payloads** at parity — both share the same Proxy instance in Architecture A v0.4.

**Test**
- T6.1 Synthetic document with 20 entities spread across layers → measure per-layer recall against the gold standard.
- T6.2 Same 20 entities returned via an MCP response → identical per-layer outcomes.

### G7 — Reversal map

**Functional**
- F7.1 For every anonymised entity, maintain a mapping from placeholder to original.
- F7.2 **Routine classes** (DS-02 Internal-Confidential, DS-03 Client-Confidential, DS-04 Personal Data below high-stakes threshold): user-side ephemeral map; destroyed at session end.
- F7.3 **High-stakes classes** (DS-05 Highly Confidential, DS-FS-06 MNPI, DS-FS-07 AML-Restricted, DS-FS-10 Counterparty-Confidential): user-side map for session use AND mirrored to escrow with full audit; retention per record-keeping policy.
- F7.4 Reversal applied to LLM output by the Anonymisation Proxy on the return leg; rendered to the operator by the Chat Frontend.
- F7.5 **Reversal map lifecycle** (explicit specification):
  - **Creation:** at the anonymisation event; bound to session-ID + matter-ID.
  - **Storage at rest:** encrypted in OS-native secure storage (macOS Keychain, Windows Credential Manager) for routine; HSM-backed or equivalent enterprise store for high-stakes.
  - **Holder:** user-side primary at all Profiles; escrow secondary at Pilot/Enterprise for high-stakes.
  - **Retrieval:** every retrieval logged with auditable identifier; access-controlled to the user (routine) or named-role list (high-stakes escrow).
  - **Expiry:** session-end destruction for routine; retention-period end for escrowed.
  - **Destruction:** explicit verifiable destruction (overwrite + zeroise); destruction event logged.

**Non-functional**
- NF7.1 The reversal map carries the sensitivity of the original content; access controls and storage are equivalently strict.
- NF7.2 Map structure: opaque placeholder strings (no reversible encoding inside the placeholder itself).
- NF7.3 The Reversal Map is owned exclusively by the Anonymisation Proxy in Architecture A v0.4. The MCP Gateway has no read or write access. This is a tightening of the v0.2 specification, which placed reversal-map read access at the MCP Gateway as part of bi-directional translation.

**Test**
- T7.1 Anonymise content → submit → receive output → reverse → originals restored correctly.
- T7.2 Session-end test: routine map verifiably destroyed at session close.
- T7.3 Escrow test: high-stakes retrieval logged; retrieval restricted to named roles; expiry triggers destruction.

### G8 — Audit log

**Functional**
- F8.1 Log every anonymisation transaction with: timestamp, user/operator-ID, session-ID, matter-ID (where applicable), Data Class detected, layer that caught it, count of entities by type, action taken.
- F8.2 The log **must not** contain the entity values themselves. The log is metadata; values live exclusively in the reversal map under stricter access controls.
- F8.3 Log retention per Profile:
  - Solo: on-machine rolling file; producible on demand.
  - Pilot: light SIEM (Datadog, Elastic) with operator-machine origin.
  - Enterprise: full integration with firm's existing SIEM (Splunk, Sentinel, Purview).
- F8.4 Log queryable by Compliance: example query — "all anonymisations involving DS-FS-06 MNPI in the last quarter, by user."
- F8.5 Log entries tamper-evident (signed hashes or equivalent chain-of-custody).
- F8.6 Audit aggregation includes events from: Chat Frontend, Anonymisation Proxy, MCP Gateway, Identity Provider, LLM Provider (where exposed by the provider).

**Non-functional**
- NF8.1 Log retention matches the firm's existing record-keeping policy for relevant Data Classes (typically 5–7 years for FS regulated communications; 6+ years for Legal matter retention).

**Test**
- T8.1 Run a battery of anonymisations across classes → query log by class → verify completeness and that no entity values appear in log content.

### G9 — Vocabulary management

**Functional**
- F9.1 Per-Client Vocabulary maintained centrally (Pilot/Enterprise) or locally (Solo).
- F9.2 Seeded by the methodology's **Generic Vocabulary** (PII patterns, financial identifiers, common formats) plus Phase 1 Client-specific additions captured in the Diligence Pack and Validation Interview.
- F9.3 Versioned; deployed to endpoints; users cannot edit locally.
- F9.4 Telemetry from endpoint detections (L1 misses caught by L2/L3) feeds a quarterly Vocabulary review by Compliance (Pilot/Enterprise) or the Owner (Solo).
- F9.5 Vocabulary update cadence: critical patterns within 24h; routine updates quarterly.
- F9.6 In Architecture A v0.4, the Vocabulary Service is a **Proxy-internal subsystem** rather than a separately-addressable supporting service. It is consumed exclusively by the Anonymisation Proxy.

**Non-functional**
- NF9.1 Vocabulary is plain text JSON (or equivalent open schema); not a vendor-proprietary format.

**Test**
- T9.1 Add a new entity to Vocabulary → endpoint receives within deployment window → subsequent document containing the entity is detected at L1.

### G10 — Class-conditional behaviour

**Functional**
- F10.1 Per Data Class (from the Data Sensitivity Matrix), the architecture's behaviour is configured:
  - L3 activation: off for routine, on for high-stakes.
  - Reversal map handling: ephemeral vs escrowed.
  - Submission verdict: Allow / Block / Allow-with-explicit-override.
  - Log retention period.
  - Required confirmation steps.
- F10.2 Class-to-behaviour mapping is sourced from the Engagement Snapshot's Data Sensitivity Matrix.
- F10.3 Mapping is versioned and frozen at Snapshot date.

**Test**
- T10.1 Submit content of each Class → verify per-class behaviour matches the Snapshot policy.

---

## 3. Functional capabilities (F1–F15)

**Strawman first-pass list. Carl will iterate.** Functional capabilities describe what the AI tool can do for the operator — the surface area of useful work it supports. The list is opinionated toward what regulated-firm operators (FS analysts, Legal paralegals, compliance officers) actually need; consumer-tier features that have no professional utility are not enumerated.

A handful of these capabilities are **load-bearing for FS workflows** and are flagged (★) where they affect the choice of frontend in a regulated-firm engagement.

| Cap | Capability | One-line description | Why it matters |
|---|---|---|---|
| **F1** | Multi-turn conversation depth | Context length and coherence across many turns within a session | Analyst and paralegal workflows often run 30–80 turns inside a single matter; weak context handling fragments the work. |
| **F2** | Response streaming | Low-latency token streaming for UX | Operators abandon tools that pause for 20s; streaming is table stakes for analyst-grade UX. |
| **F3** ★ | File upload + structured extraction | Formats supported (PDF, DOCX, XLSX, PPTX, images); extraction quality | The single most load-bearing capability for FS analyst work — pitch books, term sheets, KYC packs are all PDF and DOCX. Weak extraction means the operator does extraction by hand. |
| **F4** | Code interpreter / sandboxed execution | Run small scripts (typically Python) inside the chat session | Required for FS quant-style work, Legal time-series checks, data-quality sweeps. Sandboxing is non-negotiable for regulated firms. |
| **F5** | Web search / RAG built-in | Built-in retrieval over external sources, vs requiring external MCP | A weak built-in pushes everything to external MCP servers; a strong built-in is convenient but introduces a new data-egress surface that the architecture must govern. |
| **F6** | Multi-modal — vision | Image input + understanding | Diagrams, marked-up term-sheet scans, screen captures of regulator portals. Essential for Legal e-discovery work. |
| **F7** | Multi-modal — audio | Audio input/output, transcription | Less load-bearing for FS today; matters for client-call summarisation workflows in private-banking contexts. |
| **F8** ★ | Agent / tool-use sophistication | MCP host quality; tool-call orchestration; multi-step planning | Paralegal automation and analyst tooling depend on this. Differentiator between "chat" and "agent" categories. The Proxy/Gateway architecture is independent of this; F8 is about the frontend's MCP host capability. |
| **F9** | Conversation history / persistent memory | Memory across sessions; per-matter conversation organisation | Matter-centric work requires per-matter history. Cross-matter memory is risky for confidentiality and must be off by default at regulated firms. |
| **F10** | Prompt library / templates / system prompts | Reusable templates; system-prompt management; per-role defaults | Reduces operator drift across a team; enables Compliance-approved prompt patterns. |
| **F11** | Multi-user collaboration | Shared chats, comments, role-based views | Matters for team-based work (Pilot+); weak for sole-practitioner Solo. |
| **F12** | Export / sharing | Markdown, PDF, link sharing; copy-out fidelity | Operators paste AI output into work product — fidelity of export matters. Link sharing inside the firm is convenient; outside the firm is a data-egress risk. |
| **F13** | API access for workflow automation | Programmatic access enabling integration into other firm systems | Required for any Plan that incorporates the AI Tool into a wider workflow; absent in pure consumer-tier frontends. |
| **F14** | Custom model selection / multi-provider (BYO model) | User or admin can choose between models; multiple LLM providers supported | Enables resilience, procurement leverage, and model-fit per use case. Pure single-provider frontends are easier to govern but harder to swap. |
| **F15** | Rendering quality | Markdown, code blocks, tables, diagrams, mathematics | Affects operator productivity directly. Tables in particular matter for FS work; diagrams matter for Legal. |

**Notes.**
- The list excludes standalone "voice mode" — folded into F7.
- The list excludes "personality / character" — not relevant in a regulated-firm context.
- F8 (agent / tool-use sophistication) interacts with G5 (MCP allowlist) — sophistication of the host capability is functional, but the allowlist scope is content-control. Both dimensions rate independently.

---

## 4. Operational capabilities (O1–O12)

**Strawman first-pass list. Carl will iterate.** Operational capabilities describe how a firm deploys, operates, and changes the tool over time. They are the dimension on which most IT and InfoSec teams form their opinion of a candidate; commercial vendors typically score well here because operational polish is their differentiator.

| Cap | Capability | One-line description | Why it matters |
|---|---|---|---|
| **O1** | Deployment options | SaaS / self-hosted / hybrid / on-prem | Drives compliance posture, data residency, breach-blast-radius, and ongoing cost shape. Self-hostable OSS is the standard for content-control-sensitive firms; SaaS is the standard for functional-velocity-sensitive firms. |
| **O2** | Scaling envelope | Single-user → small team → enterprise | Some candidates ceiling at small-team; others are built for enterprise. Right-sizing matters because over-sized solutions impose operational burden that defeats the engagement. |
| **O3** | SSO / IdP integration | SAML, OIDC, OAuth | Effectively mandatory at Pilot+; absence is a hard disqualifier in mid/large firms. |
| **O4** | User lifecycle management | Provisioning, deprovisioning, JIT account creation (SCIM where applicable) | Critical for Enterprise. Manual lifecycle is operationally infeasible above ~50 users. |
| **O5** | High availability + disaster recovery | Documented HA architecture; tested DR | Becomes load-bearing once the tool is on the critical path for analyst work; not relevant at Solo. |
| **O6** | Backup / restore | Conversation history, configurations, vocabulary | Loss of conversation history is a compliance event in some FS contexts (record-keeping obligation). |
| **O7** | Update cadence + change management | Release frequency; change-control posture; LTS branches | Enterprise procurement requires a stable update cadence and a credible LTS posture; consumer-tier vendors often ship breaking changes. |
| **O8** | Vendor support model | Community / paid / SLA tiers | Determines what happens when something breaks at 03:00. OSS-only with no paid tier may not be acceptable to risk teams. |
| **O9** | Cost shape | Per-seat / per-call / per-token; predictability | Per-token consumption-based pricing creates budget unpredictability that some Finance teams will not accept. Per-seat is simpler but penalises light usage. |
| **O10** | Open-source licence terms | Licence name; commercial-use restrictions; revenue-share clauses | Apparent OSS can carry surprise commercial terms (e.g., Open WebUI's revenue-share above 50 users). Licence review is mandatory before adoption. |
| **O11** | Configuration management | Declarative / GUI / CLI; reproducibility across environments | Reproducible config is essential for staging→production deployment and for change-control evidence. |
| **O12** | Observability / monitoring hooks | Prometheus, OpenTelemetry, application logs accessible to firm tooling | Required to integrate into the firm's existing monitoring. Black-box SaaS without observability hooks is a Plan-level risk to flag. |

---

## 5. Compliance capabilities (C1–C10)

**Strawman first-pass list. Carl will iterate.** Compliance capabilities are the ones a firm needs to demonstrate to regulators, clients, and internal auditors. They overlap with Content Control (G1–G10) and Operational (O1–O12) but answer a different question: "can we evidence this in a regulator examination?" rather than "does this work?".

| Cap | Capability | One-line description | Why it matters |
|---|---|---|---|
| **C1** | Audit-trail completeness | Per-action, per-user, per-content-class tagged audit | The evidence basis for everything else. Without C1, all other compliance posture is unverifiable. |
| **C2** | Data retention controls | Configurable per data class; programmatic purge | Required to meet record-keeping obligations and right-to-be-forgotten demands without manual ticket queues. |
| **C3** | Access controls / RBAC | Per-feature, per-tool, per-conversation granularity | Per-conversation access is the differentiator at Enterprise — the right to read a matter's chat is the same access decision as the right to read the matter file. |
| **C4** | Security certifications | SOC 2 Type 2, ISO 27001, FedRAMP, Cyber Essentials Plus | Procurement gates at most regulated firms. UK Cyber Essentials Plus is rarely held by US AI vendors — a recurring blocker. |
| **C5** | DLP integration hooks | SIEM, CASB, DLP integration to surface AI-Tool events alongside other channels | A regulated firm typically already has DLP infrastructure; the AI Tool's events must flow into it. |
| **C6** | Regulator-reporting hooks | MNPI flagging, suspicious-activity flagging, SAR-style escalation paths | FS-specific; folds AI Tool usage into existing surveillance and reporting infrastructure. |
| **C7** | Data residency options | Geographic region selection (EU, UK, US) | Hard requirement at most EU and UK firms; some US firms also require US-only. |
| **C8** | Contractual data treatment | No-training clauses; retention SLA; subprocessor list; DPA template | The non-technical mirror of the technical content controls. Even with anonymisation, contractual posture matters for the worst case. |
| **C9** | Subprocessor disclosure | Transparency about who else touches the data (CDN, sub-cloud, contracted ops) | Required for GDPR Art. 28 and for many client-NDA obligations. |
| **C10** | Right-to-be-forgotten / DSAR support | Programmatic data subject access; programmatic deletion paths | GDPR / UK GDPR mandate. Manual paths do not scale; absence is a Plan-level risk. |

---

## 6. Trust posture (T1–T7)

**Strawman first-pass list. Carl will iterate.** Trust posture captures vendor characteristics that are largely independent of the feature set. These are the questions a CCO or general counsel asks before approving a vendor — and the questions a sceptical compliance officer asks even after approval.

| Cap | Capability | One-line description | Why it matters |
|---|---|---|---|
| **T1** | Open-source vs commercial | Auditable source code vs vendor trust | OSS allows the firm (or a paid auditor) to verify behaviour; commercial requires trust + contract. Neither is unambiguously better — the trade-off is against O7 update cadence and O8 vendor support. |
| **T2** | Vendor breach history | Publicly disclosed incidents; severity; response posture | Recent breach history is a defensible reason to reject a vendor; a long clean history is not a guarantee but is a signal. |
| **T3** | Data residency / sovereignty | Geographic options; legal jurisdiction the vendor operates under | Some FS firms reject vendors operating under specific jurisdictions for sovereignty reasons; this is independent of where the data is hosted. |
| **T4** | Independent audit posture | Third-party security audits published; bug bounty programme; transparency report | A vendor that publishes audits is differentiable from one that merely claims certifications. |
| **T5** | Longevity / acquisition risk | Vendor maturity; financial health; ownership stability; risk of acquisition disruption | A vendor that may be acquired by a competitor of the Client, or that may go out of business in 12 months, is a Plan-level risk to flag. |
| **T6** | Vendor governance | Community-governed (foundation, multi-vendor) vs single-vendor controlled | Single-vendor OSS can be relicensed (HashiCorp, Elastic, Redis precedents); foundation-governed OSS is harder to weaponise. |
| **T7** | Pricing model stability | Predictability of pricing over multi-year contracts; surprise-clause history | Past behaviour predicts future behaviour. Vendors with a history of mid-contract price changes are a procurement risk. |

---

## 7. Component evaluation matrix

**Strawman first-pass ratings. Carl will iterate.** The matrix below scores candidate components against the capabilities most relevant to their category. Cells use a deliberately small symbol set:

- **✓** — capability is satisfied in full (or to a degree that meets typical regulated-firm requirements at the relevant Profile)
- **◐** — capability is partially satisfied (specific limitations to be captured in the Plan)
- **✗** — capability is not satisfied
- **?** — insufficient evidence to rate; investigation needed before adoption
- **N/A** — capability does not apply to this component category

Ratings are first-pass strawman, captured for Carl's iteration. Use **?** liberally for cells where evidence is thin; do not paper over uncertainty with false confidence. Vendor entries are descriptive evaluations, not procurement recommendations (per the Independent Advisor Posture in §1.6).

### 7.1 Chat Frontends — candidates

The candidates below are the Architecture A frontend candidates per project memory `project_architecture_a_frontend_landscape_2026_05`. Content Control capabilities (G-rows) are rated against the frontend's contribution to the architecture's overall capability (e.g., a frontend that exposes paste cleanly contributes to G1; the actual detection is the Proxy's job).

| Capability | LibreChat | Cherry Studio | Open WebUI | TypingMind Custom |
|---|---|---|---|---|
| **Content Control** | | | | |
| G1 Paste contribution | ✓ | ✓ | ✓ | ✓ |
| G2 File-upload routing | ◐ | ◐ | ◐ | ? |
| G3 URL handling | ✗ | ✗ | ✗ | ✗ |
| G4 Filesystem (MCP-side) | ✓ | ◐ | ✓ | ? |
| G5 MCP host (Pattern 1) | ✓ | ✓ | ◐ | ? |
| G6 L4 checkpoint render | ◐ | ◐ | ◐ | ? |
| G7 Reversal render | ✓ | ✓ | ✓ | ✓ |
| G8 Audit emission | ◐ | ◐ | ✓ | ✓ |
| G9 Vocabulary | N/A | N/A | N/A | N/A |
| G10 Class-conditional render | ? | ? | ? | ? |
| **Functional** | | | | |
| F1 Multi-turn depth | ✓ | ✓ | ✓ | ✓ |
| F2 Streaming | ✓ | ✓ | ✓ | ✓ |
| F3 File extraction ★ | ✓ | ◐ | ✓ | ? |
| F4 Code interpreter | ✓ (sandboxed Docker) | ◐ | ✓ | ◐ |
| F5 Web search built-in | ◐ | ◐ | ✓ | ? |
| F6 Vision | ✓ | ✓ | ✓ | ? |
| F7 Audio | ◐ | ◐ | ◐ | ? |
| F8 Agent / MCP host ★ | ✓ | ✓ | ◐ | ? |
| F9 Persistent history | ✓ | ✓ | ✓ | ✓ |
| F10 Prompt library | ✓ | ✓ | ✓ | ✓ |
| F11 Multi-user collab | ✓ | ✗ | ✓ | ✓ |
| F12 Export / sharing | ✓ | ✓ | ✓ | ✓ |
| F13 API access | ✓ | ✗ | ✓ | ◐ |
| F14 Multi-provider | ✓ | ✓ | ✓ | ✓ |
| F15 Rendering quality | ✓ | ✓ | ✓ | ✓ |
| **Operational** | | | | |
| O1 Deployment options | Self-hosted | Desktop only | Self-hosted | Self-hosted, commercial |
| O2 Scaling envelope | Pilot–Enterprise | Solo only | Enterprise | Enterprise |
| O3 SSO / IdP | ✓ (OIDC/SAML/LDAP) | ✗ | ✓ | ✓ |
| O4 SCIM | ◐ | ✗ | ✓ | ✓ |
| O5 HA + DR | ◐ (self-deployed) | ✗ | ◐ (self-deployed) | ? |
| O6 Backup / restore | ◐ | ◐ | ◐ | ? |
| O7 Update cadence | ✓ active | ✓ active | ✓ active | ? |
| O8 Vendor support | Community | Community | Community + paid | Commercial (paid) |
| O9 Cost shape | Free | Free | Free / revenue-share >50 users | Per-seat licence |
| O10 Licence | MIT | OSS (verify) | BSD-3 + revenue-share | Commercial |
| O11 Config management | ✓ (Docker, env) | ◐ | ✓ | ? |
| O12 Observability | ◐ | ✗ | ✓ | ? |
| **Compliance** | | | | |
| C1 Audit-trail completeness | ◐ | ◐ | ✓ (three-level verbosity) | ? |
| C2 Data retention controls | ◐ | ◐ | ✓ | ? |
| C3 RBAC | ✓ | ✗ | ✓ | ✓ |
| C4 Security certifications | ✗ (self-deployed) | ✗ | ✗ (self-deployed) | ✓ (SOC 2 Type II vendor-attested) |
| C5 DLP/SIEM integration | ◐ | ✗ | ✓ | ? |
| C6 Regulator-reporting hooks | ✗ | ✗ | ✗ | ✗ |
| C7 Data residency | Self-controlled | Self-controlled | Self-controlled | Self-controlled |
| C8 Contractual data treatment | N/A (OSS) | N/A (OSS) | N/A (OSS) | ✓ |
| C9 Subprocessor disclosure | N/A | N/A | N/A | ? |
| C10 RTBF / DSAR support | ◐ | ◐ | ✓ | ? |
| **Trust posture** | | | | |
| T1 OSS / commercial | OSS (MIT) | OSS | OSS (BSD-3 + clause) | Commercial |
| T2 Breach history | None publicly known | None publicly known | None publicly known | None publicly known |
| T3 Residency / sovereignty | Self-controlled | Country-of-origin caveat for some firms | Self-controlled | US-headquartered |
| T4 Independent audit | ✗ | ✗ | ✗ | ✓ |
| T5 Longevity / acquisition risk | ✓ active community | ◐ smaller team | ✓ active community | ? smaller commercial |
| T6 Vendor governance | Community-governed | Single-vendor OSS | Community-governed | Single-vendor commercial |
| T7 Pricing model stability | N/A (free OSS) | N/A (free OSS) | Revenue-share clause is a change-of-terms precedent | ? |

### 7.2 Chat Frontends — anti-candidates

These frontends are **prevented by Bypass Control** under Architecture A — they have no integration path that respects the Anonymisation Proxy chokepoint. They are listed here for completeness so the Catalogue can be used to answer the recurring buyer question "why not just use ChatGPT?".

| Capability | Claude Desktop Chat | Claude Desktop Cowork | claude.ai web | ChatGPT consumer | Microsoft Copilot | Google Gemini |
|---|---|---|---|---|---|---|
| **Content Control** | | | | | | |
| G1–G10 (any) | ✗ (no proxy path) | ✗ (no proxy path) | ✗ (no proxy path) | ✗ | ✗ | ✗ |
| **Functional** | | | | | | |
| F-rows | Strong | Strong (with agent capabilities) | Strong | Strong | Strong | Strong |
| **Operational** | | | | | | |
| O3 SSO | ✓ (Team/Enterprise) | ✓ (Team/Enterprise) | ✓ | ✓ (commercial tiers) | ✓ | ✓ |
| O7 Update cadence | Vendor-controlled | Vendor-controlled | Vendor-controlled | Vendor-controlled | Vendor-controlled | Vendor-controlled |
| **Compliance** | | | | | | |
| C4 Certifications | ✓ (SOC 2, ISO 27001 — Anthropic) | ✓ (SOC 2, ISO 27001 — Anthropic) | ✓ | ◐ (commercial tier only) | ✓ | ✓ |
| C8 No-training contract | ✓ (Team/Enterprise) | ✓ (Team/Enterprise) | ✓ (Team/Enterprise) | ◐ (commercial tier only; default-on training at consumer tier) | ✓ | ◐ |
| **Trust posture** | | | | | | |
| T1 OSS / commercial | Commercial | Commercial | Commercial | Commercial | Commercial | Commercial |

The defining trait of every row above is **G1–G10 ✗**: anti-candidacy is not a feature weakness, it is an architectural incompatibility. Consumer-tier offerings additionally fail C8 (training by default) — a hard disqualifier for FS content. This is the Vector B exposure surface (per the three-vector risk model) that Bypass Control exists to close.

### 7.3 Anonymisation Proxies — candidates

Proxy candidates per project memory `project_gateway_vendor_landscape_snapshot_2026_05`. Functional capabilities (F-rows) largely do not apply to a Proxy — it is an infrastructure component, not a user-facing tool — so most F-rows are marked N/A. Operational, Compliance, and Trust posture remain highly relevant.

| Capability | Grepture | Strac | Cyberhaven | Limina (ex-Private AI) |
|---|---|---|---|---|
| **Content Control** | | | | |
| G1 Paste | ✓ | ✓ (endpoint agent) | ✓ (endpoint agent) | ◐ |
| G2 File upload | ? (verify with vendor) | ✓ (OCR on images/PDFs) | ✓ | ✓ |
| G3 URL fetch+anonymise | ✗ | ✗ | ✗ | ✗ |
| G4 Filesystem | N/A | N/A | N/A | N/A |
| G5 MCP allowlist+relay | ✗ (not its category) | ◐ (named connectors only) | ✗ | ✗ |
| G6 Multi-layer detection | ✓ (L1+L2; L3 cloud-tier) | ✓ | ✓ | ✓ |
| G7 Reversal map | ✓ (reversible tokenisation headline feature) | ? (reversal API status unclear) | ✗ (redact-only) | ✓ |
| G8 Audit emission | ✓ | ✓ | ✓ | ✓ |
| G9 Vocabulary management | ◐ (verify scale) | ✓ | ✓ | ✓ |
| G10 Class-conditional | ◐ | ✓ | ✓ | ◐ |
| **Functional** | | | | |
| F-rows | N/A | N/A | N/A | N/A |
| **Operational** | | | | |
| O1 Deployment options | OSS self-hosted or EU cloud | Commercial SaaS | Commercial SaaS | Commercial SaaS or self-hosted |
| O2 Scaling envelope | Solo → Enterprise | Pilot → Enterprise | Enterprise | Pilot → Enterprise |
| O3 SSO / IdP | ◐ | ✓ | ✓ | ✓ |
| O4 SCIM | ◐ | ✓ | ✓ | ? |
| O5 HA + DR | ◐ (cloud tier) | ✓ | ✓ | ? |
| O6 Backup / restore | ◐ | ✓ | ✓ | ? |
| O7 Update cadence | ✓ active | ✓ | ✓ | ✓ |
| O8 Vendor support | Community + paid | Commercial paid | Commercial paid | Commercial paid |
| O9 Cost shape | Free / per-request cloud tier | Per-seat | Per-seat | Per-seat or per-call |
| O10 Licence | OSS (verify exact) | Commercial | Commercial | Commercial |
| O11 Config management | ◐ | ✓ | ✓ | ? |
| O12 Observability | ◐ | ✓ | ✓ | ? |
| **Compliance** | | | | |
| C1 Audit-trail completeness | ◐ | ✓ | ✓ | ✓ |
| C2 Data retention controls | ✓ ("zero-data mode" stores only metadata) | ✓ | ✓ | ✓ |
| C3 RBAC | ◐ | ✓ | ✓ | ✓ |
| C4 Security certifications | ? (verify) | ✓ SOC 2 / ISO 27001 | ✓ SOC 2 / ISO 27001 | ✓ SOC 2 / ISO 27001 |
| C5 DLP/SIEM integration | ◐ | ✓ | ✓ | ✓ |
| C6 Regulator-reporting hooks | ✗ | ◐ | ◐ | ? |
| C7 Data residency | EU cloud / self-controlled | ✓ (multi-region) | ✓ (multi-region) | ✓ |
| C8 Contractual data treatment | N/A (OSS) for self-host; ✓ for cloud | ✓ | ✓ | ✓ |
| C9 Subprocessor disclosure | ? | ✓ | ✓ | ✓ |
| C10 RTBF / DSAR support | ◐ | ✓ | ✓ | ✓ |
| **Trust posture** | | | | |
| T1 OSS / commercial | OSS (with commercial cloud tier) | Commercial | Commercial | Commercial |
| T2 Breach history | None publicly known | None publicly known | None publicly known | None publicly known |
| T3 Residency / sovereignty | EU cloud available; self-host elsewhere | US-headquartered | US-headquartered | Canadian (post-rebrand from Private AI) |
| T4 Independent audit | ? | ✓ | ✓ | ✓ |
| T5 Longevity / acquisition risk | ◐ (smaller community) | ◐ (early-stage commercial) | ✓ (better-funded) | ◐ (rebrand transition risk) |
| T6 Vendor governance | OSS + single-vendor commercial cloud | Single-vendor commercial | Single-vendor commercial | Single-vendor commercial |
| T7 Pricing model stability | Free OSS; cloud-tier pricing watch | ? | ? | ? |

**Notes on the Proxy candidates.**
- **Grepture** is the canonical reference for Architecture A and is the only candidate that names reversible tokenisation as a headline feature. Its scope limit (Claude API only, not Claude Desktop) is fine for Architecture A but disqualifies it for any Cowork-based use case — which is by definition Architecture B territory.
- **Strac** is the closest single commercial fit on the endpoint side (paste + file drop + OCR + named Claude Desktop coverage), but its reversal API status is unclear in public material and must be confirmed in writing during procurement. Several cells in the Strac column carry latent uncertainty even where shown as ✓.
- **Cyberhaven** is strong on endpoint interception and audit but does not appear to offer reversible tokenisation — it is a redact-only candidate, which limits Architecture A fit.
- **Limina** (rebranded from Private AI, March 2026) is a strong detection-engine candidate. Lower trust-posture confidence during the rebrand transition; re-evaluate at the next refresh.

---

## 8. Trade-off patterns

The matrix above is designed to surface trade-offs rather than collapse them into a composite score. Common patterns visible in the strawman ratings:

### 8.1 "Strong Content Control, weak Functional"

Typical of self-hosted open-source frontends (LibreChat, Open WebUI). Strong on G-rows because they integrate cleanly with the Proxy and respect the chokepoint, and on C-rows because the Client controls deployment. Weaker on functional polish than vendor-attested commercial alternatives — F-rows often have ◐ where the OSS project has not prioritised the feature.

### 8.2 "Strong Functional, weak Content Control"

Typical of consumer-tier vendor frontends (ChatGPT, Gemini, Microsoft Copilot, claude.ai web). Excellent functional capabilities; comprehensive in F-rows. Catastrophic in Content Control because they cannot be put behind the Anonymisation Proxy — every G-row is ✗ by architectural incompatibility, not by feature gap. Bypass Control exists to neutralise this pattern.

### 8.3 "Strong Compliance, weak Operational"

Typical of vendors with strong certification portfolios but heavy deployment ergonomics. Cyberhaven exhibits some of this pattern at the Pilot scale. The Plan should weight C-rows against the firm's procurement gates and O-rows against the firm's IT operational maturity; weak operational posture with strong compliance is sometimes the right answer (and vice versa).

### 8.4 "Strong Trust posture, weak Functional"

Typical of older or smaller OSS projects with strong community governance and clean licence terms but limited feature breadth. Cherry Studio at Solo exhibits a benign version of this; older OSS chat UIs (some of the disqualified candidates in `project_architecture_a_frontend_landscape_2026_05`) exhibit a malignant version where the trust posture cannot compensate for the missing capability.

### 8.5 "Strong Compliance, weak Trust posture"

A less common pattern — vendors with thorough certifications and audit trails whose underlying ownership, breach history, or governance creates discomfort. T-rows and C-rows are independent and can diverge. A vendor can be SOC 2 Type 2 attested and simultaneously a poor trust-posture choice if (for example) it has been acquired by a competitor of the Client.

### 8.6 Weighting by engagement type

The five dimensions are not weighted equally for every engagement. Suggested defaults:

| Engagement context | Highest weight | Mid weight | Lowest weight |
|---|---|---|---|
| **Solo (Boot Camp Essentials)** | Operational simplicity (O); Functional sufficiency (F) | Content Control (G); Compliance (C) | Trust posture (T) — Solo cannot afford deep vendor diligence |
| **Pilot** | Balanced across all five | — | — |
| **Enterprise (general)** | Compliance (C); Content Control (G) | Operational (O); Trust posture (T) | Functional (F) — must meet a threshold, not optimise |
| **FS (Financial Services, including FSP)** | Compliance (C); Trust posture (T); Content Control (G) | Operational (O) | Functional (F) — typically narrower needs than horizontal Enterprise |
| **Legal** | Compliance (C); Content Control (G); Functional F3 (file extraction) ★ | Operational (O); Trust posture (T) | Functional rest |

These are starting points for the Plan's weighting discussion, not prescriptions. The Engagement Snapshot freezes the chosen weighting alongside the rest of the Plan's frozen state.

### 8.7 The hidden trade-off — Content Control vs Functional velocity

The deepest trade-off in the matrix is between Content Control and Functional velocity. The Architecture A composition (open-source frontend + Proxy) buys strong Content Control by accepting slower Functional evolution than vendor-attested commercial frontends. The Architecture B composition (forthcoming) inverts that trade-off — accepting weaker Content Control posture in exchange for native Cowork-grade functional capabilities. Neither is wrong; the Plan picks the right side of the trade-off per Use Case and per Client.

This is the Catalogue's most important honest acknowledgement: there is no candidate that is strong on every dimension. The Plan exists to make the trade-off deliberate.

---

## 9. Versioning and change log

- **Document version:** v0.3 (Draft, 2026-05-19)
- **Companion documents:** `reference-architecture-a.md` v0.4 (current); `reference-architecture-b.md` (forthcoming); `capability-watchlist.md` (forthcoming)
- **Engagement Snapshot reference:** Plans freeze the Catalogue version in use; subsequent Catalogue updates do not retroactively apply.
- **Next scheduled refresh:** annual, aligned with the Product Landscape Refresh. Out-of-cycle revisions triggered by material market change.

### Change log

- **v0.3 (2026-05-19)** — **Renamed from "Content Gateway Specification" to "Capability Catalogue".** Reframed scope from single-dimension (content control only) to multi-dimensional (five dimensions). Realigned **G5** to **Architecture A v0.4** — Gateway responsibility is now allowlist + per-call audit + request/response relay; the Proxy owns all anonymisation work including outbound MCP-response anonymisation, and exclusively owns the Reversal Map and Vocabulary Service as internal subsystems. Added §3 Functional, §4 Operational, §5 Compliance, §6 Trust posture dimensions (strawman first-pass content for Carl's iteration). Added §7 Component evaluation matrix covering Chat Frontends (candidates and anti-candidates) and Anonymisation Proxies. Added §8 Trade-off patterns and engagement-type weighting guidance. Audience and posture reminders (Independent Advisor Posture; Accountability Preservation Principle) explicit in §1. Predecessor v0.2 entry annotated as superseded; audit trail preserved.
- **v0.2 (2026-05-18)** — *(Superseded by v0.3 — scope expanded from Content Gateway to multi-dimensional Catalogue; G5 realigned to Architecture A v0.4. Entry preserved for audit trail of methodology evolution.)* Major elaboration of **G5** to bi-directional translation: the MCP Gateway specified as a translation membrane (reverses tokens inbound to the MCP server; anonymises real values outbound to the LLM). Added explicit shared-reversal-map requirement, parity requirement with the Anonymisation Proxy's detection stack, trust-boundary statement for MCP servers, three new conformance tests. Worked example documented (Siemens calendar query).
- **v0.1 (2026-05-18)** — *(Superseded.)* Initial draft as Content Gateway Specification. Captured the 10-capability spec, three Profiles, conformance criteria, and market-gap acknowledgments based on 2026-05-18 product landscape research.
