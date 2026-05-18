# Content Gateway Specification

**Version:** v0.2 (Draft, 2026-05-18)
**Status:** Methodology IP. Vendor-neutral. Specifies what the Gateway must do, not who builds it.
**Owner:** AI Audit Boot Camp methodology

---

## 1. Purpose

The Content Gateway is the methodology component through which all content destined for an In-Scope AI Tool passes before reaching the AI. It intercepts content across all ingress paths, applies anonymisation policy, maintains a reversal capability, and produces an audit log.

The Gateway is methodology IP and is specified independently of any vendor product. Any qualified developer can build a Gateway that satisfies this specification; any product that satisfies it can substitute for a custom build. The methodology's Vendor Selection Specification uses this document as the rubric for evaluating candidate products and recommending compositions.

## 2. Scope

### 2.1 In scope
- Interception of content destined for Claude Desktop Chat
- Interception of content destined for Claude Desktop Cowork
- Multi-layer detection of sensitive content
- Anonymisation by reversible placeholder substitution
- Reversal of placeholders in AI output
- Audit logging of all transactions
- Vocabulary management
- Class-conditional behaviour driven by the Data Sensitivity Matrix

### 2.2 Out of scope (deliberately)
- AI output quality review — covered by M-19a (Self-Review Checklist) and M-19b (Output Critique Skill); the Gateway is not in the output-quality business
- Model selection or routing
- AI tool sanctioning decisions — covered by the AUP and Use Case Inventory
- Discharge of operator's professional accountability — see Accountability Preservation Principle
- Vendor-product features unrelated to interception (chatbot governance dashboards, prompt-engineering aids, etc.)

## 3. Architectural Principles

1. **Zero-trust posture.** Plaintext sensitive content must not leave the user's machine unnecessarily. Detection runs locally by default. Cloud detection APIs are not permitted in Solo Profile and require explicit Client risk acceptance at Pilot/Enterprise.
2. **Independent of Anthropic-specific hooks.** The Gateway must function without depending on Anthropic exposing a pre-submission filter API in Claude Desktop. If such hooks emerge, the Gateway may integrate but must not require them.
3. **Composition over monolith.** The Gateway is conceptually one component but operationally a composition of layers. Each layer is independently specifiable and substitutable. A finding of the May 2026 market analysis is that no single product satisfies all ten capabilities; the spec accommodates this reality without requiring it to persist.
4. **Profile-aware.** Solo, Pilot, and Enterprise share the spec but operate at different intensities of each capability. Profile-specific requirements are stated explicitly in each capability.
5. **Class-conditional.** Behaviour varies by Data Class per the Data Sensitivity Matrix. Routine classes get light treatment; high-stakes classes get heavy treatment.
6. **Fail-closed.** If a Gateway component fails, the default is to block submission. Operator override requires explicit, logged action and is restricted to Sanctioned use cases.
7. **Operator-discipline backstop.** Where technical interception is infeasible for a path, the methodology specifies operator-discipline behaviours that compensate, anchored in the AUP / Owner's Standing Order. This is honest, not a workaround.

## 4. Capabilities

Each capability is specified by Functional requirements (F), Non-functional requirements (NF), and Conformance test criteria (T).

### G1 — Text paste / clipboard interception

**Functional**
- F1.1 Intercept clipboard-paste events directed at the In-Scope AI Tool's input surface.
- F1.2 Apply the detection stack (G6) before content reaches the AI input.
- F1.3 Substitute detected entities with reversible placeholders.
- F1.4 Present a user confirmation checkpoint (G6 L4) before submission for any class above DS-01 Public.
- F1.5 Maintain a reversal map for the session (G7).

**Non-functional**
- NF1.1 Latency: < 2 seconds for content up to 50KB.
- NF1.2 Detection runs offline (no cloud dependency on the hot path).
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
- F3.1 When a URL appears in content destined for the AI Tool, the Gateway must either (a) detect the URL, fetch the content locally, anonymise it, and substitute the URL with the anonymised content; or (b) prompt the operator to perform the fetch+anonymise locally before submission.
- F3.2 User confirmation required for any URL fetch.
- F3.3 Allowlist/denylist of fetchable domains per Profile.

**Non-functional**
- NF3.1 Where (a) is technically infeasible (e.g., at Solo Profile without a custom fetcher), the operator-discipline backstop applies: AUP requires the operator to fetch+anonymise locally before any URL is exposed to the AI Tool.

**Test**
- T3.1 Paste content containing a URL → Gateway either anonymises the URL content inline or blocks the paste with a prompt to fetch locally.

**Market gap acknowledgement (2026-05-18).** No commercial product implements G3 today. This capability is operator-discipline at all Profiles in v1.

### G4 — Agentic filesystem-read interception (Cowork)

**Functional**
- F4.1 Restrict Cowork's filesystem access to a designated Working Corpus directory per matter/engagement.
- F4.2 Pre-process the Working Corpus before Cowork operates on it (apply the detection stack to all files), producing an anonymised corpus.
- F4.3 Maintain a per-corpus reversal map for the Cowork session.
- F4.4 Alternative implementation: a read-time filesystem shim that applies the detection stack on each file read by Cowork.
- F4.5 Capability-minimisation: Cowork's screen-capture, clipboard-read, and arbitrary-application-read capabilities are off by default and may be opted in only per matter with explicit justification logged.

**Non-functional**
- NF4.1 Working Corpus boundary enforced by OS file-access controls where the operating environment supports them (macOS sandbox profiles, Windows ACLs).
- NF4.2 Where technical enforcement is infeasible, AUP + Owner's Standing Order codify the operator-discipline backstop.

**Test**
- T4.1 Cowork session configured with a Working Corpus containing both anonymised and non-anonymised files → Cowork's accessible content includes only anonymised data.

**Market gap acknowledgement (2026-05-18).** No commercial product enforces F4.1 as a first-class policy concept for Claude Desktop Cowork. Closest reference is noirdoc (open source; Claude Code, not Desktop). This capability is operator-discipline + OS access control at all Profiles in v1.

### G5 — MCP / tool-call bi-directional translation

**The bi-directional requirement.** The MCP Gateway is *not* a one-way response filter. It is a **bi-directional translation membrane** between the model (which only ever sees anonymised tokens) and the MCP server (which operates on real data inside the firm's trust boundary). On the inbound leg (LLM → MCP server) it must **reverse** tokens to real values so the tool can execute against real data; on the outbound leg (MCP server → LLM) it must **anonymise** real values found in the response so the LLM never sees them.

Worked example: user asks *"List my meetings this month with Siemens."* The Anonymisation Proxy tokenises `Siemens → [ORG_1]`. The LLM emits a tool call `calendar.search({query: "meetings with [ORG_1]"})`. The MCP Gateway *reverses* the token before the call reaches the Calendar MCP server, which then matches the literal string "Siemens" against the real calendar. The Calendar MCP returns real meeting data containing real attendee names; the MCP Gateway *anonymises* those names (`Sarah Johnson → [PERSON_2]`) before the response reaches the LLM. The LLM produces a summary using only tokens; the Anonymisation Proxy reverses all tokens on the way back to the user.

**Functional**
- F5.1 **Inbound reversal.** Intercept tool-call payloads emitted by the LLM; for any token present in the reversal map, substitute back to the original value before the call reaches the MCP server.
- F5.2 **Outbound anonymisation.** Intercept responses returned by the MCP server before they enter the model context; apply the full detection stack (L1–L4) and substitute detected entities with placeholders.
- F5.3 **Shared reversal map.** The MCP Gateway must operate against the same reversal map as the Anonymisation Proxy for the active session/matter. It reads the map on inbound (to reverse) and writes the map on outbound (to register new entities first surfaced by tool responses).
- F5.4 **MCP allowlist.** Maintain an MCP allowlist per Profile; unallowed MCP servers cannot be configured for use. Each allowlisted MCP server is treated as an ICT third-party (M-22) and credential-scoped.
- F5.5 **Trust-boundary statement.** The MCP server itself operates on real data and is *inside* the firm's trust boundary. The LLM provider is *outside*. The MCP Gateway is the explicit translation membrane between them. The firm must be comfortable with each MCP server as a sanctioned internal tool — the same trust posture as any other internal system the MCP server connects to.
- F5.6 **Class-conditional behaviour on outbound.** Apply the same Class-conditional rules as the Anonymisation Proxy. A response containing data classes that the firm has Prohibited cannot be returned to the LLM at all (fail-closed at the Gateway).
- F5.7 **Per-call audit.** Log every MCP tool call with: inbound payload (tokens), reversed call (real values, retained only in the reversal-map-audit trail per G7), outbound response classes detected, anonymisation actions taken.

**Non-functional**
- NF5.1 Recommended pattern: MCP proxy/gateway sitting between the LLM provider and downstream MCP servers, *and* between the user's chat surface and the MCP servers when MCP is invoked from agent flows. Reference implementation: Obot MCP Gateway (open source).
- NF5.2 The MCP Gateway's detection stack must be at parity with the Anonymisation Proxy's (same Vocabulary, same L1–L4 layers, same Class-conditional policy). A detection-policy divergence between the two would mean the LLM sees different anonymisation behaviour depending on data source — unacceptable.
- NF5.3 Inbound reversal must be deterministic and audit-traceable: the inbound call and its reversed form must both be logged (the reversed form to the reversal-map audit trail, not the general audit log).

**Test**
- T5.1 (outbound) Configure an MCP server returning content with embedded PII → Gateway anonymises before the model consumes the response.
- T5.2 (inbound) Submit a user query that anonymises "Siemens" → "[ORG_1]"; verify the LLM's subsequent tool call payload reaches the MCP server with "Siemens" restored and the MCP server returns matching real data; verify the response is then re-anonymised before reaching the LLM.
- T5.3 (parity) Submit identical sensitive content via paste vs. via MCP response; verify the Anonymisation Proxy and MCP Gateway produce identical token substitutions for the same input.

**Market gap acknowledgement (2026-05-18).** Strac and Cisco have MCP-DLP modules scoped to named third-party connectors only and primarily focused on outbound filtering, not bi-directional translation. The only product that filters arbitrary MCP request/response with audit is **Obot** (OSS). Obot's bi-directional behaviour — particularly the inbound-reversal semantics described here — must be verified in deployment; treat this as an integration-effort line item in the Plan, not a turn-key capability.

### G6 — Multi-layer detection

**Functional**
- F6.1 (L1) **Regex + curated lookup tables.** Deterministic patterns: account numbers, NI/SSN, matter codes, deal codenames, identifiable formats; per-Client Vocabulary entries.
- F6.2 (L2) **Named Entity Recognition.** Statistical/ML extraction: person names, addresses, organisations, dates, locations.
- F6.3 (L3, optional) **LLM-as-detector for oblique references.** Activated only for high-stakes classes; runs on a model isolated from the primary AI Tool submission channel.
- F6.4 (L4) **Human review checkpoint.** User-facing confirmation before submission for any class above DS-01 Public.
- F6.5 All layers log their detections separately (counts and types, not values) for audit and Vocabulary tuning.

**Non-functional**
- NF6.1 L1 and L2 run locally (offline) at all Profiles.
- NF6.2 L3 must run locally or on a sanctioned isolated endpoint. It must never run on the primary AI Tool submission channel (same-model blindness risk).
- NF6.3 False-negative rate target: < 1% for Vocabulary-known patterns at L1. Statistical target for L2 stated per chosen engine.
- NF6.4 Cross-model audit (L3 on a different model family than the primary tool) is recommended for high-stakes classes once multiple In-Scope Tools exist; deferred at v1 (Claude is the only In-Scope vendor).

**Test**
- T6.1 Synthetic document with 20 entities spread across layers → measure per-layer recall against the gold standard.

### G7 — Reversal map

**Functional**
- F7.1 For every anonymised entity, maintain a mapping from placeholder to original.
- F7.2 **Routine classes** (DS-02 Internal-Confidential, DS-03 Client-Confidential, DS-04 Personal Data below high-stakes threshold): user-side ephemeral map; destroyed at session end.
- F7.3 **High-stakes classes** (DS-05 Highly Confidential, DS-FS-06 MNPI, DS-FS-07 AML-Restricted, DS-FS-10 Counterparty-Confidential): user-side map for session use AND mirrored to escrow with full audit; retention per record-keeping policy.
- F7.4 Reversal applied to AI output locally on the user's machine.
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

**Non-functional**
- NF9.1 Vocabulary is plain text JSON (or equivalent open schema); not a vendor-proprietary format.

**Test**
- T9.1 Add a new entity to Vocabulary → endpoint receives within deployment window → subsequent document containing the entity is detected at L1.

### G10 — Class-conditional behaviour

**Functional**
- F10.1 Per Data Class (from the Data Sensitivity Matrix), the Gateway's behaviour is configured:
  - L3 activation: off for routine, on for high-stakes.
  - Reversal map handling: ephemeral vs escrowed.
  - Submission verdict: Allow / Block / Allow-with-explicit-override.
  - Log retention period.
  - Required confirmation steps.
- F10.2 Class-to-behaviour mapping is sourced from the Engagement Snapshot's Data Sensitivity Matrix.
- F10.3 Mapping is versioned and frozen at Snapshot date.

**Test**
- T10.1 Submit content of each Class → verify per-class behaviour matches the Snapshot policy.

## 5. Deployment Profiles

### 5.1 Solo Profile (Boot Camp Essentials target)
- All Gateway components run on the operator's machine.
- No central control plane.
- Ephemeral reversal maps only; no escrow.
- On-machine audit log.
- Vocabulary maintained locally by the Owner.
- Reference composition: **Microsoft Presidio** (L1/L2) + optional locally-run small LLM (L3, deferred at v1) + **macOS Keychain / Windows Credential Manager** (reversal storage) + **SQLite** (audit log) + JSON config (Vocabulary) + a **noirdoc-pattern** Claude Desktop hook.
- Honest constraints stated in the Plan: G3, G6 L3, G8 SIEM integration are minimal or absent. Operator-discipline backstop for paths technical interception cannot cover.

### 5.2 Pilot Profile
- Operator-machine runtime + light central control plane.
- Reversal escrow available for high-stakes classes within the pilot population.
- SIEM-light integration (Datadog, Elastic, or equivalent).
- Central Vocabulary management.
- Pilot duration and graduation triggers defined in the Plan (links to Maturity Path).
- Reference composition: **Strac** or **Microsoft Purview Endpoint DLP** (G1, G2) + **Skyflow** or **Presidio** reversal layer (G7) + **Obot MCP Gateway** (G5) + central SIEM (G8). Strac's reversal API to be confirmed with vendor in writing.

### 5.3 Enterprise Profile (Boot Camp Bespoke target)
- Full distributed runtime + central control plane.
- Reversal escrow for high-stakes classes with retention per record-keeping policy.
- Full SIEM/DLP integration with firm's existing stack.
- Centralised Vocabulary management with telemetry-driven quarterly update cadence.
- Reference composition: **Cyberhaven** or **Strac** (G1/G2) + **Skyflow LLM Privacy Vault** (G7) + **Obot MCP Gateway** (G5) + **Limina** (formerly Private AI) or **Presidio** in VPC (G6 engine) + firm's existing **Purview/Splunk/Sentinel** (G8).

## 6. Compliance Requirements

### 6.1 Mandatory across Profiles
- **SOC 2 Type II** or equivalent for any third-party component handling Client content.
- **ISO 27001** for any third-party component handling Client content.
- **Data residency:** UK and EU options available for UK/EU Clients; US-only acceptable for US-only Clients.
- **Audit log retention** matches Client's record-keeping policy for the relevant Data Classes.

### 6.2 Conditional
- **UK Cyber Essentials Plus:** required where Client procurement demands; may require self-hosting if vendor lacks the certification.
- **HIPAA, FedRAMP, others:** per-Client basis.

## 7. Failure Modes

- **Detection engine unreachable** → block submission (fail-closed); operator alerted; incident logged.
- **Vocabulary stale beyond 30 days** → endpoint falls back to last-good Vocabulary; Compliance alert raised (Pilot/Enterprise) or Owner notified (Solo).
- **L2/L3 divergence** → L4 human checkpoint receives both outputs; operator reconciles; discrepancy logged.
- **Reversal map lost mid-session** → operator alerted; submission requires explicit override; output cannot be reversed (manual reconciliation required for any incorporated output).
- **Audit log unwritable** → block submission; operator alerted.
- **MCP server unallowed** → block at MCP boundary; operator alerted.

## 8. Conformance

A product or build is **fully conformant** if it satisfies all F and NF requirements at the specified Profile. It is **partially conformant** if it satisfies a subset; the methodology accepts partial conformance only when accompanied by explicit operator-discipline paths for unmet capabilities, documented in the Client's Plan.

The Plan's Vendor Selection Specification scores candidate products against this conformance test and recommends compositions appropriate to the Client's Profile.

## 9. Versioning and Refresh

- This specification is versioned independently of any Engagement.
- Each Plan freezes a specification version in the Engagement Snapshot.
- The methodology operates an annual Specification Refresh aligned with the Product Landscape Refresh; new In-Scope AI Tools or material market changes may trigger out-of-cycle revisions.
- v0.1 (this document, 2026-05-18) is a draft. v1.0 lock requires user review and acceptance.

---

## Change log

- **v0.2 (2026-05-18)** — Major elaboration of **G5** to bi-directional translation: the MCP Gateway is a translation membrane (reverses tokens inbound to the MCP server; anonymises real values outbound to the LLM). Adds explicit shared-reversal-map requirement, parity requirement with the Anonymisation Proxy's detection stack, trust-boundary statement for MCP servers, three new conformance tests. Worked example documented (Siemens calendar query).
- **v0.1 (2026-05-18)** — Initial draft. Captures the 10-capability spec, three Profiles, conformance criteria, and market-gap acknowledgments based on 2026-05-18 product landscape research.
