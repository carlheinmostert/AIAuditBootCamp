# Jurisdiction FS Regex Library — Cloud Dashboard Companion

**Version:** v0.1 (2026-05-20)
**Status:** Methodology IP. Companion to `jurisdiction-fs-regex-library.md`. Patterns formatted for direct entry into Grepture Cloud dashboard's Find Pattern field.

This file lists every pattern from the library in **single-backslash form** suitable for direct entry into the Grepture Cloud rules-management UI. The main library file uses double-backslash JSON-escaped form because it embeds the patterns into a `rules.json` for OSS Docker self-hosting; the dashboard takes patterns as raw regex strings.

**Empirical confirmation 2026-05-20** that Grepture Cloud's Find & Replace operates on extracted message content (not raw JSON body) means bare-digit patterns are safe in cloud — the JSON-corruption risks documented in the main library §6 ordering guidance do not apply to cloud-deployed patterns. The OSS Docker proxy at `grepture/src/actions/find-replace.ts` runs `ctx.body.replace(pattern, action.replace)` on the whole JSON string; in cloud the scope is `messages[].content.text` and similar conversation fields, so structural numerics like `max_tokens:128000` and JSON keys like `thinking`/`metadata`/`messages` cannot be matched.

> **Cloud action mechanics (empirically confirmed 2026-05-21):** In the Grepture Cloud dashboard, reversible patterns are configured via the **Find & Replace** action with the **Mode dropdown set to "Mask & Restore"**. Setting that mode reveals two additional fields: Token Prefix (use the rule's identifier prefix, e.g. `tok_uk_ni_`) and TTL seconds (3600 is a sensible default). Set "Apply to" to **Both** so the inbound request is masked AND the outbound response is restored. Patterns below are listed in Find Pattern form; the action and mode mechanics are uniform.

For each rule below: `Find Pattern` is what to paste into the dashboard, `Replace With` is the placeholder, `Case Sensitive` should be OFF (the `(?i)` inline flag in some patterns is redundant but harmless).

---

## 1. UK identifiers

### 1.1 UK National Insurance number (NINO)

- **Find Pattern:** `\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z]\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b`
- **Replace With:** `[UK_NI_NUMBER]`
- **Notes:** HMRC NINO letter constraints applied at regex level. False-positive risk low.

### 1.2 UK sort code

- **Find Pattern:** `\b\d{2}-\d{2}-\d{2}\b`
- **Replace With:** `[UK_SORT_CODE]`
- **Notes:** Hyphen-delimited form only. The main library's pattern allows space or hyphen separators (`\b\d{2}[- ]?\d{2}[- ]?\d{2}\b`) which subsumes bare 6-digit runs and collides with SA universal branch code; the hyphen-only variant published here is more specific and avoids that collision in cloud deployments where the dashboard's priority slot for "UK sort code" is fixed. If the prospect's traffic includes space-separated or unseparated sort codes, swap in `\b\d{2}[- ]?\d{2}[- ]?\d{2}\b` and accept the universal-branch-code collision per main-library §6.

### 1.3 UK bank account number

- **Find Pattern:** `\b\d{8}\b`
- **Replace With:** `[UK_ACCOUNT_NUMBER]`
- **Notes:** High false-positive risk in isolation — any 8-digit run matches. Cloud Find & Replace operates on message content only, so JSON structural numerics are not at risk; however, prose mentions of any 8-digit value (years like `20260520`, order numbers, etc.) will be replaced. Order this rule *after* UK Companies House (which also matches 8 digits but is more specific).

### 1.4 Unique Taxpayer Reference (UTR)

- **Find Pattern:** `\b\d{10}K?\b`
- **Replace With:** `[UK_UTR]`
- **Notes:** Collides with UK NHS number (10 digits) and SARS TRN (10 digits) on shape. The optional trailing `K` is a HMRC payment routing marker, not part of the canonical UTR. In a UK-context engagement order UTR before SARS TRN; in a mixed deployment accept that ambiguous 10-digit runs resolve to whichever rule has higher dashboard priority.

### 1.5 UK NHS number

- **Find Pattern:** `\b\d{3}[- ]?\d{3}[- ]?\d{4}\b`
- **Replace With:** `[UK_NHS_NUMBER]`
- **Notes:** Mod-11 checksum not validated. The 3-3-4 grouping also matches some phone-number renderings — order this rule *after* the reversible PII layer's `phone` detector so canonical phone forms are caught with reversibility intact.

### 1.6 UK passport number

- **Find Pattern:** `\b\d{9}\b`
- **Replace With:** `[UK_PASSPORT_NUMBER]`
- **Notes:** Catastrophic false-positive risk — any 9-digit run matches. Cloud scope contraction (message content only) eliminates the JSON-corruption risk but does not eliminate the prose false-positive risk. Consider dropping from cloud deployments unless the prospect explicitly wants passport-number coverage; alternatively gate with a literal `passport` context in a per-endpoint override rule.

### 1.7 UK IBAN

- **Find Pattern:** `\bGB\d{2}[A-Z]{4}\d{14}\b`
- **Replace With:** `[UK_IBAN]`
- **Notes:** Very specific (22-char `GB` prefix + 4-letter bank code + 14 digits). Mod-97 country-and-check validation is *not* performed. Order *before* the bare UK sort code and UK account number rules so the IBAN catch-all fires first and the embedded 6-digit sort code + 8-digit account number segments do not get separately replaced.

### 1.8 UK Companies House number

- **Find Pattern:** `\b(?:[A-Z]{2}\d{6}|\d{8})\b`
- **Replace With:** `[UK_COMPANY_NUMBER]`
- **Notes:** Overlaps with UK account number (1.3) on the 8-digit alternative. Order Companies House *before* account number — the 2-letter-prefix variant (`SC123456`, `NI654321`, `OC987654`) is more specific and benefits from being matched first.

### 1.9 UK VAT number

- **Find Pattern:** `\b(?:GB|XI)?\s?\d{9}(?:\d{3})?\b`
- **Replace With:** `[UK_VAT_NUMBER]`
- **Notes:** The bare 9-digit alternative collides with UK passport (1.6). Without the `GB`/`XI` prefix the two are indistinguishable. Mod-97 check digit on leading 7 digits not validated. Branch-trader 12-digit variant supported via the optional `(?:\d{3})?` trailing group.

## 2. South Africa identifiers

### 2.1 SA ID number (DoB-validated)

- **Find Pattern:** `\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12][0-9]|3[01])\d{4}[01][89]\d\b`
- **Replace With:** `[ZA_ID_NUMBER]`
- **Notes:** **Improved over main library §4.1.** The bare-13-digit form (`\b\d{13}\b`) catches any 13-digit run and is over-broad. This DoB-validated variant requires the first 6 digits to parse as a valid `YYMMDD` (month 01–12, day 01–31) and constrains the citizenship digit to `0/1` and the A digit to `8/9` per the Identification Act, 1997 format. Luhn checksum on the trailing Z digit is still *not* validated (Grepture Cloud Find & Replace is structure-only). False-positive surface collapses from "any 13-digit run" to "any 13-digit run with valid YYMMDD prefix and valid citizenship/A constraints", which in FS prospect traffic is overwhelmingly SA IDs. This pattern *replaces* the prior library entry; the bare form remains in `jurisdiction-fs-regex-library.rules.json` for OSS Docker compatibility until that file is regenerated.

### 2.2 SA passport number

- **Find Pattern:** `\b[A-Z]\d{8}\b`
- **Replace With:** `[ZA_PASSPORT_NUMBER]`
- **Notes:** One letter + 8 digits = 9 characters. Leading letter conventionally `A` for standard passports, `M` for Maxi. The published-convention letter-prefix discriminates SA passport from UK passport (bare 9 digits, rule 1.6) cleanly. Older SA passport series may not conform to the leading-letter convention; detection-only.

### 2.3 SARS Income Tax reference number (TRN)

- **Find Pattern:** `\b[01239]\d{9}\b`
- **Replace With:** `[ZA_TAX_NUMBER]`
- **Notes:** **Judgement call on leading-digit constraint.** Main library §4.3 (sourced from SARS guidance and OECD TIN documentation) constrains the SARS TRN first digit to `0/1/2/3/9` — the published constraint is `[01239]`, not `[0123]`. This dashboard companion preserves the `[01239]` form. Collides with UK UTR (1.4) and UK NHS number (1.5) on shape; the leading-digit constraint discriminates only when the colliding UK identifier happens to start with `4–8`. In a SA-focused engagement order this rule first; in a mixed deployment accept the collision and resolve by dashboard priority.

### 2.4 SA VAT vendor number

- **Find Pattern:** `\b4\d{9}\b`
- **Replace With:** `[ZA_VAT_NUMBER]`
- **Notes:** Leading-digit-`4` constraint cleanly discriminates SA VAT from SARS TRN (leading `0/1/2/3/9`) by construction — no overlap. No public checksum specification; vendor verification via SARS eFiling vendor search.

### 2.5 SA company registration number (CIPC)

- **Find Pattern:** `\b\d{4}/\d{6}/\d{2}\b`
- **Replace With:** `[ZA_COMPANY_NUMBER]`
- **Notes:** Very specific (slash-delimited `YYYY/NNNNNN/NN` form). Catches the post-2008 canonical format only; older CIPC registrations with shorter sequence parts will not match.

### 2.6 SA bank account number

- **Find Pattern:** `\b\d{10,11}\b`
- **Replace With:** `[ZA_ACCOUNT_NUMBER]`
- **Notes:** **Narrowed from main library.** Main library §4.6 uses `\b\d{9,11}\b`. The 9-digit lower bound collides with UK passport (1.6) and SA passport's all-digit interpretation; narrowing to 10–11 digits in the cloud-dashboard companion reduces the false-positive surface at the cost of missing Standard Bank legacy 9-digit accounts. If the prospect runs Standard Bank legacy accounts in volume, widen back to `\b\d{9,11}\b` and accept the collision. Severe false-positive risk regardless — order this rule *last* in the SA numeric band.

### 2.7 SA universal branch code

- **Find Pattern:** `\b\d{6}\b`
- **Replace With:** `[ZA_BRANCH_CODE]`
- **Notes:** Bare 6-digit form. Collides with the alternative UK sort code form (`\b\d{6}\b` without hyphen delimiters). In the cloud dashboard, ordering universal branch code *after* UK sort code (1.2, hyphen-delimited only) means hyphenated 6-digit runs go to `[UK_SORT_CODE]` and bare 6-digit runs go to `[ZA_BRANCH_CODE]`. Universal branch codes are *not* PII in the strict sense — they are public infrastructure identifiers — but FS prospects often want them tokenised as part of transaction-data hygiene.

### 2.8 SA cellphone number

- **Find Pattern:** `(?:\+27|0)(?:6[0-4]|7[1-46-9]|8[1-4])\d{7}`
- **Replace With:** `[ZA_CELLPHONE_NUMBER]`
- **Notes:** **Judgement call on ICASA prefix gating.** A simpler bare form (`\b(?:\+27|0)\d{9}\b`) would catch all 10-digit numbers with `+27` or `0` prefix, including landlines. The main library's ICASA-prefix-aware form (060–064, 071–074, 076–079, 081–084) is published here for parity. If the prospect's traffic includes SA landlines that they want tokenised under the same placeholder, swap in the simpler form. Order *after* the reversible PII layer's `phone` detector so canonical phone forms are caught with reversibility intact.

### 2.9 SA medical aid number

- **Find Pattern:** `\b\d{6,10}\b`
- **Replace With:** `[ZA_MEDICAL_AID_NUMBER]`
- **Notes:** Format varies by scheme; per-scheme pattern required for production. The 6–10 digit generalisation is a placeholder for v0.1; massive collision surface with every other numeric identifier in the library. Ship only when the prospect explicitly wants medical-aid coverage in scope; otherwise drop from the cloud deployment and revisit with a scheme-specific custom rule.

### 2.10 FSCA FSP number

- **Find Pattern:** `\bFSP\s?\d{3,6}\b`
- **Replace With:** `[ZA_FSP_NUMBER]`
- **Notes:** **Judgement call on length and literal gate.** Main library §4.10 documents the observed digit-length range as 3–6 from FSCA register documents (`[verify]` marker — no published format spec). The literal `FSP` prefix gate is preserved here because dropping it explodes the false-positive surface to any 3–6 digit run. If the prospect's traffic references FSP numbers without the literal prefix, expect missed detections; the production path is a per-prospect custom rule with an authoritative FSP-number length range from the prospect's actual FSCA filings.

## 3. Cross-jurisdiction identifiers

### 3.1 Legal Entity Identifier (LEI)

- **Find Pattern:** `\b[A-Z0-9]{18}\d{2}\b`
- **Replace With:** `[INTL_LEI]`
- **Notes:** 20 characters: 18 alphanumeric + 2-digit Mod-97-10 checksum (not validated). The 18-alphanumeric-then-2-digit shape is a strong structural signature; false-positive rate is low in FS-context traffic.

### 3.2 ISIN (International Securities Identification Number)

- **Find Pattern:** `\b[A-Z]{2}[A-Z0-9]{9}\d\b`
- **Replace With:** `[INTL_ISIN]`
- **Notes:** 12 characters: 2-letter ISO 3166 country + 9 alphanumeric NSIN + 1-digit Luhn check (not validated). Specific enough to ship without literal gating.

### 3.3 SWIFT/BIC code

- **Find Pattern:** `\b[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b`
- **Replace With:** `[INTL_SWIFT_BIC]`
- **Notes:** 8 or 11 characters. **Crucial empirical note 2026-05-20:** in OSS Docker this pattern matched JSON keys like `thinking`/`metadata`/`messages` (6 letters + 2 alphanumeric) when applied to the raw request body and corrupted the request structure. In Grepture Cloud the Find & Replace scope is restricted to extracted message content, so JSON keys are not in the match scope and this pattern is safe. The main library's equivalent decomposed form `\b[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b` is structurally identical (4-letter bank code + 2-letter country code + 2-char location); the consolidated `[A-Z]{6}` form is used here for dashboard compactness.

### 3.4 International IBAN

- **Find Pattern:** `\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b`
- **Replace With:** `[INTL_IBAN]`
- **Notes:** 2-letter ISO country prefix + 2-digit check + 11–30 alphanumeric BBAN. Mod-97 country-and-check validation not performed. Collides with UK IBAN (1.7) — the country-prefix constraint means any UK string starting with `GB` will match both. Order this rule *after* UK IBAN so UK strings receive the UK-specific replacement.

---

## 4. Ordering guidance for cloud dashboard

The Grepture Cloud rules-management UI exposes explicit priority via drag-reorder. The general principle is **more specific rules at higher priority**. Within this library the priority order should be:

1. **Strongly-typed, multi-segment patterns first** — UK IBAN (1.7), International IBAN (3.4), SA company registration (2.5), LEI (3.1), ISIN (3.2), SWIFT/BIC (3.3), SA cellphone (2.8). These have hard structural constraints (literal country prefixes, slashes, fixed lengths with mixed character classes) and false-positive rates are low.
2. **Letter-constrained patterns next** — UK NINO (1.1), SA passport (2.2), UK Companies House (1.8 — the letter-prefixed alternative). The letter-class constraints discriminate well.
3. **Digit-constrained patterns** — UK VAT (1.9, leading `GB`/`XI`), SA VAT (2.4, leading `4`), SARS TRN (2.3, leading `[01239]`), FSCA FSP (2.10, literal `FSP` gate), SA ID (2.1, DoB-validated). These narrow the digit class with a discriminating leading character or prefix.
4. **Hyphenated/grouped digit patterns** — UK sort code (1.2, hyphen-delimited), UK NHS (1.5, 3-3-4 grouped).
5. **Bare-digit catch-alls last** — UK passport (1.6, 9 digits), UK account number (1.3, 8 digits), SA bank account (2.6, 10–11 digits), SA universal branch code (2.7, 6 digits), SA medical aid (2.9, 6–10 digits). These have the broadest false-positive surfaces and should fire only after every more-specific rule has had first refusal.

Specific overlap-resolution pairs to set in dashboard priority order (higher rule wins):

- **UK IBAN (1.7) > UK sort code (1.2) > UK account number (1.3)** — IBAN-embedded segments must not be separately replaced.
- **UK Companies House (1.8) > UK account number (1.3)** — 8-digit collision resolves to the more specific letter-prefixed company class.
- **UK VAT (1.9) > UK passport (1.6)** — 9-digit collision resolves to VAT when the `GB`/`XI` prefix or 12-digit branch-trader form is present.
- **SA VAT (2.4) > SARS TRN (2.3)** — by leading-digit construction these do not collide, but ordering VAT first keeps the dashboard view consistent.
- **SA cellphone (2.8) > SA bank account (2.6)** — 10-digit collision resolves to cellphone when ICASA prefix matches.
- **International IBAN (3.4) below UK IBAN (1.7)** — UK strings receive UK-specific replacement.
- **SWIFT/BIC (3.3) anywhere in the upper band** — in cloud the JSON-key-collision risk is gone, so dashboard placement is purely about ordering against other 8-character alphanumeric patterns (LEI tail, ISIN body); no hard ordering constraint required.

The reversible-layer-before-jurisdiction-block guidance from main library §6 does not apply in Cloud Pro, because cloud custom patterns participate in the reversal-map machinery themselves. The entire jurisdiction block runs as part of the reversible pipeline; ordering is purely about which placeholder label wins for overlapping shapes, not about which rule corrupts the reversal property.

---

**See also:** the full dashboard authoring step-by-step (login → API Config → Rules → action mode mechanics → priority drag-reorder → Apply-to scope) is in `docs/test-runbooks/pilot-mac-test-cloud.md` §5. This file specifies the patterns; the runbook specifies the dashboard procedure.
